import React, { useState, useEffect } from 'react';
import { adminService, AdminUserRecord } from '../../../services/adminService';
import { getErrorMessage } from '../../../utils/errorMessage';
import {
  UserCheck,
  Search,
  XCircle,
  AlertCircle,
  Eye,
  Award,
  RefreshCw,
  FileDown,
  X,
  Mail,
  Calendar,
  ShieldCheck,
  Check,
  CheckCircle2,
} from 'lucide-react';

function normalizeCertifications(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((c) => String(c).trim()).filter(Boolean);
  }
  if (typeof raw === 'string' && raw.trim()) {
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

export const TrainerApprovalPage: React.FC = () => {
  const [trainers, setTrainers] = useState<AdminUserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Action Modals
  const [selectedTrainer, setSelectedTrainer] = useState<AdminUserRecord | null>(null);
  const [viewDetailsTrainer, setViewDetailsTrainer] = useState<AdminUserRecord | null>(null);
  const [dossierDocs, setDossierDocs] = useState<
    Array<{
      id: string;
      title: string;
      category: string;
      issuer: string;
      credentialId?: string;
      issueDate?: string;
      expiryDate?: string;
      status?: string;
      documentUrl?: string;
    }>
  >([]);
  const [dossierLoading, setDossierLoading] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const openTrainerDossier = async (trainer: AdminUserRecord) => {
    setViewDetailsTrainer(trainer);
    setDossierDocs([]);
    setDossierLoading(true);
    try {
      const dossier = await adminService.getTrainerDossier(trainer._id);
      const docs = dossier?.metadata?.verificationDocuments;
      setDossierDocs(Array.isArray(docs) ? docs : []);
    } finally {
      setDossierLoading(false);
    }
  };

  const fetchTrainers = () => adminService.getTrainers();

  const loadTrainers = async () => {
    setLoading(true);
    try {
      const data = await fetchTrainers();
      setTrainers(data);
    } catch {
      setToast({ type: 'error', message: 'Failed to synchronize trainer accreditation queue.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchTrainers()
      .then((data) => {
        if (active) setTrainers(data);
      })
      .catch(() => {
        if (active) setToast({ type: 'error', message: 'Failed to synchronize trainer accreditation queue.' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const formatEmailFeedback = (emailNotification?: {
    sent: boolean;
    recipient?: string;
    configurationRequired?: boolean;
    error?: string;
  }) => {
    if (!emailNotification) return '';
    if (emailNotification.sent) {
      return ` Notification email sent to ${emailNotification.recipient || 'applicant'}.`;
    }
    if (emailNotification.configurationRequired) {
      return ' Email notification skipped (SMTP configuration required).';
    }
    return ` Email delivery unavailable (${emailNotification.error || 'SMTP error'}).`;
  };

  const handleApprove = async (trainer: AdminUserRecord) => {
    setActionLoading(true);
    try {
      const res = await adminService.approveTrainer(trainer._id);
      setToast({
        type: 'success',
        message: `Accreditation granted for ${trainer.fullName || trainer.name}.${formatEmailFeedback(
          res?.emailNotification
        )}`,
      });
      await loadTrainers();
    } catch (err: unknown) {
      setToast({
        type: 'error',
        message: getErrorMessage(err, 'Failed to approve trainer credentials.'),
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTrainer) return;
    if (!rejectionReason.trim()) {
      setToast({ type: 'error', message: 'Please specify the reason for accreditation denial.' });
      return;
    }

    const isRevoke = selectedTrainer.trainerStatus === 'approved';
    setActionLoading(true);
    try {
      const res = isRevoke
        ? await adminService.revokeTrainer(selectedTrainer._id, rejectionReason.trim())
        : await adminService.rejectTrainer(selectedTrainer._id, rejectionReason.trim());
      setToast({
        type: 'success',
        message: `${
          isRevoke ? 'Accreditation revoked' : 'Application rejected'
        } for ${selectedTrainer.fullName || selectedTrainer.name}.${formatEmailFeedback(
          res?.emailNotification
        )}`,
      });
      setSelectedTrainer(null);
      setRejectionReason('');
      await loadTrainers();
    } catch (err: unknown) {
      setToast({
        type: 'error',
        message: getErrorMessage(err, 'Failed to update accreditation status.'),
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleExportCSV = () => {
    const exportData = trainers.map((t) => ({
      ID: t._id,
      FullName: t.fullName || t.name,
      Email: t.email,
      Designation: t.title || 'Personal Trainer',
      Status: t.trainerStatus || 'pending',
      JoinedDate: t.createdAt ? new Date(t.createdAt).toLocaleDateString() : 'N/A',
      Certifications: normalizeCertifications(t.metadata?.certifications).join('; '),
    }));
    adminService.exportToCSV('trainer-accreditation-queue', exportData);
  };

  // Filter logic
  const filteredTrainers = trainers.filter((t) => {
    const certs = normalizeCertifications(t.metadata?.certifications).join(' ').toLowerCase();
    const matchesSearch =
      (t.fullName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      certs.includes(searchTerm.toLowerCase());

    const status = t.trainerStatus || 'pending';
    const matchesTab = activeTab === 'all' || status === activeTab;

    return matchesSearch && matchesTab;
  });

  const pendingCount = trainers.filter((t) => (t.trainerStatus || 'pending') === 'pending').length;
  const approvedCount = trainers.filter((t) => t.trainerStatus === 'approved').length;
  const rejectedCount = trainers.filter((t) => t.trainerStatus === 'rejected').length;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Toast Alert */}
      {toast && (
        <div
          className={`p-4 rounded-xl text-sm font-medium flex items-center justify-between border ${
            toast.type === 'success'
              ? 'bg-[#EBF7F1] text-[#159B65] border-[#159B65]/30'
              : 'bg-[#F4F8F6] text-[#26332D] border-[#26332D]/30'
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#159B65]" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 text-[#26332D]" />
            )}
            <span>{toast.message}</span>
          </div>
          <button onClick={() => setToast(null)} className="p-1 hover:opacity-75">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#26332D]">Trainer Accreditation Queue</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Review professional credentials, fitness certifications, and approve or revoke coach onboarding.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-white text-[#26332D] text-xs font-semibold hover:bg-[#F4F8F6] transition shadow-sm"
          >
            <FileDown className="w-4 h-4 text-[#4A5B53]" />
            <span>Export Queue CSV</span>
          </button>
          <button
            onClick={loadTrainers}
            className="p-2.5 rounded-xl border border-[#DDE7E2] bg-white hover:bg-[#F4F8F6] text-[#4A5B53] transition shadow-sm"
            title="Reload queue"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Queue Stat Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div
          onClick={() => setActiveTab('pending')}
          className={`cursor-pointer bg-white p-5 rounded-2xl border transition shadow-sm ${
            activeTab === 'pending'
              ? 'border-[#159B65] ring-2 ring-[#159B65]/20'
              : 'border-[#DDE7E2] hover:border-[#159B65]/40'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Pending Review</span>
            <div className="w-8 h-8 rounded-lg bg-[#F4F8F6] text-[#26332D] border border-[#DDE7E2] flex items-center justify-center font-bold">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-bold text-[#26332D] mt-2">{pendingCount}</div>
          <p className="text-[11px] text-[#4A5B53] mt-1">Applications awaiting credential approval</p>
        </div>

        <div
          onClick={() => setActiveTab('approved')}
          className={`cursor-pointer bg-white p-5 rounded-2xl border transition shadow-sm ${
            activeTab === 'approved'
              ? 'border-[#159B65] ring-2 ring-[#159B65]/20'
              : 'border-[#DDE7E2] hover:border-[#159B65]/40'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Accredited Coaches</span>
            <div className="w-8 h-8 rounded-lg bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-bold text-[#159B65] mt-2">{approvedCount}</div>
          <p className="text-[11px] text-[#4A5B53] mt-1">Verified and active on platform</p>
        </div>

        <div
          onClick={() => setActiveTab('rejected')}
          className={`cursor-pointer bg-white p-5 rounded-2xl border transition shadow-sm ${
            activeTab === 'rejected'
              ? 'border-[#159B65] ring-2 ring-[#159B65]/20'
              : 'border-[#DDE7E2] hover:border-[#159B65]/40'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Denied / Rejected</span>
            <div className="w-8 h-8 rounded-lg bg-[#F4F8F6] text-[#4A5B53] border border-[#DDE7E2] flex items-center justify-center font-bold">
              <XCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-bold text-[#26332D] mt-2">{rejectedCount}</div>
          <p className="text-[11px] text-[#4A5B53] mt-1">Denied or revoked certifications</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex flex-col lg:flex-row gap-4 items-center justify-between">
        <div className="relative w-full lg:w-96">
          <Search className="w-4 h-4 text-[#4A5B53] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search candidates by name, email or certs..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-[#DDE7E2] text-[#26332D] focus:border-[#159B65] focus:outline-none placeholder:text-[#4A5B53]/60"
          />
        </div>

        <div className="flex items-center gap-1.5 p-1 bg-[#F4F8F6] rounded-xl border border-[#DDE7E2] w-full lg:w-auto overflow-x-auto">
          {([
            { id: 'all', label: `All Candidates (${trainers.length})` },
            { id: 'pending', label: `Pending Review (${pendingCount})` },
            { id: 'approved', label: `Approved (${approvedCount})` },
            { id: 'rejected', label: `Rejected (${rejectedCount})` },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-white text-[#159B65] shadow-xs'
                  : 'text-[#4A5B53] hover:text-[#26332D]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Application Queue Cards Grid */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-[#DDE7E2] p-12 text-center">
          <RefreshCw className="w-8 h-8 text-[#159B65] animate-spin mx-auto mb-2" />
          <p className="text-xs text-[#4A5B53] font-medium">Loading accreditation dossier...</p>
        </div>
      ) : filteredTrainers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#DDE7E2] p-12 text-center">
          <Award className="w-12 h-12 text-[#DDE7E2] mx-auto mb-3" />
          <h3 className="text-sm font-bold text-[#26332D]">No applications in this category</h3>
          <p className="text-xs text-[#4A5B53] mt-1 max-w-sm mx-auto">
            There are currently no trainer candidates matching the selected status filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredTrainers.map((trainer) => {
            const status = trainer.trainerStatus || 'pending';
            const isPending = status === 'pending';
            const isApproved = status === 'approved';
            const certs = normalizeCertifications(trainer.metadata?.certifications);
            const bio =
              trainer.description ||
              trainer.metadata?.bio ||
              'No professional biography statement submitted yet.';
            const expYears = trainer.metadata?.yearsExperience ?? trainer.metadata?.experienceYears;

            return (
              <div
                key={trainer._id}
                className="bg-white rounded-2xl border border-[#DDE7E2] p-5 shadow-sm flex flex-col justify-between hover:shadow-md transition min-w-0"
              >
                <div className="min-w-0">
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#DDE7E2]">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-[#EBF7F1] text-[#159B65] font-bold flex items-center justify-center text-sm shrink-0">
                        {trainer.fullName?.charAt(0) || trainer.name?.charAt(0) || 'T'}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-[#26332D] text-sm leading-tight truncate">
                          {trainer.fullName || trainer.name || 'Candidate Coach'}
                        </h3>
                        <p className="text-[11px] text-[#4A5B53] flex items-center gap-1 mt-0.5 truncate">
                          <Mail className="w-3 h-3 shrink-0" />
                          <span className="truncate">{trainer.email}</span>
                        </p>
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 whitespace-nowrap ${
                        isApproved
                          ? 'bg-[#EBF7F1] text-[#159B65]'
                          : isPending
                          ? 'bg-[#F4F8F6] text-[#26332D] border border-[#DDE7E2]'
                          : 'bg-[#26332D] text-white'
                      }`}
                    >
                      {status}
                    </span>
                  </div>

                  <div className="py-3.5 space-y-2.5 text-xs">
                    <div>
                      <span className="text-[11px] text-[#4A5B53] block font-medium">Designation / Specialty</span>
                      <span className="font-semibold text-[#26332D]">
                        {trainer.title || trainer.metadata?.specialty || 'Personal Trainer'}
                      </span>
                    </div>

                    <div>
                      <span className="text-[11px] text-[#4A5B53] block font-medium">Certifications & Accreditations</span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {certs.length > 0 ? (
                          certs.map((c, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded-md bg-[#F4F8F6] text-[#26332D] border border-[#DDE7E2] text-[10px] font-medium"
                            >
                              {c}
                            </span>
                          ))
                        ) : (
                          <span className="text-[11px] text-[#4A5B53]">No certifications listed</span>
                        )}
                      </div>
                    </div>

                    <div>
                      <span className="text-[11px] text-[#4A5B53] block font-medium">Bio Statement</span>
                      <p className="text-[#4A5B53] text-[11px] mt-0.5 leading-relaxed break-words">
                        {bio}
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-[#4A5B53] pt-1">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-[#159B65]" />
                        Applied: {trainer.createdAt ? new Date(trainer.createdAt).toLocaleDateString() : 'Recent'}
                      </span>
                      <span>{expYears !== undefined ? `Exp: ${expYears} yrs` : 'Experience N/A'}</span>
                    </div>
                  </div>
                </div>

                {/* Card Action Footer */}
                <div className="pt-3 border-t border-[#DDE7E2] flex flex-wrap items-center justify-between gap-2">
                  <button
                    onClick={() => void openTrainerDossier(trainer)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DDE7E2] text-[#4A5B53] hover:text-[#26332D] hover:bg-[#F4F8F6] text-xs font-semibold transition"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Dossier</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    {isPending ? (
                      <>
                        <button
                          onClick={() => setSelectedTrainer(trainer)}
                          disabled={actionLoading}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#DDE7E2] text-[#26332D] hover:bg-[#F4F8F6] text-xs font-semibold transition disabled:opacity-50"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Deny</span>
                        </button>
                        <button
                          onClick={() => handleApprove(trainer)}
                          disabled={actionLoading}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#159B65] text-white hover:bg-[#159B65] text-xs font-semibold transition shadow-sm disabled:opacity-50"
                        >
                          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                          <span>Approve</span>
                        </button>
                      </>
                    ) : isApproved ? (
                      <button
                        onClick={() => setSelectedTrainer(trainer)}
                        className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-[#26332D] hover:bg-[#F4F8F6] text-xs font-semibold transition"
                      >
                        Revoke Accreditation
                      </button>
                    ) : (
                      <button
                        onClick={() => handleApprove(trainer)}
                        disabled={actionLoading}
                        className="px-3 py-2 rounded-xl bg-[#159B65] text-white hover:bg-[#159B65] text-xs font-semibold transition disabled:opacity-50"
                      >
                        Re-Approve
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: View Full Dossier */}
      {viewDetailsTrainer && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-lg w-full p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-[#DDE7E2]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#EBF7F1] text-[#159B65] font-bold flex items-center justify-center">
                  {viewDetailsTrainer.fullName?.charAt(0) || 'C'}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#26332D]">
                    {viewDetailsTrainer.fullName || viewDetailsTrainer.name}
                  </h3>
                  <p className="text-xs text-[#4A5B53]">{viewDetailsTrainer.email}</p>
                </div>
              </div>
              <button
                onClick={() => setViewDetailsTrainer(null)}
                className="p-1.5 rounded-lg text-[#4A5B53] hover:text-[#26332D]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-4 text-xs">
              <div className="bg-[#F4F8F6] p-3 rounded-xl border border-[#DDE7E2] grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[#4A5B53] block">Status:</span>
                  <span className="font-bold capitalize text-[#159B65]">
                    {viewDetailsTrainer.trainerStatus || 'pending'}
                  </span>
                </div>
                <div>
                  <span className="text-[#4A5B53] block">Designation:</span>
                  <span className="font-bold text-[#26332D]">
                    {viewDetailsTrainer.title || viewDetailsTrainer.metadata?.specialty || 'Personal Trainer'}
                  </span>
                </div>
                <div>
                  <span className="text-[#4A5B53] block">Submission Date:</span>
                  <span className="font-semibold text-[#26332D]">
                    {viewDetailsTrainer.createdAt ? new Date(viewDetailsTrainer.createdAt).toLocaleDateString() : 'N/A'}
                  </span>
                </div>
                <div>
                  <span className="text-[#4A5B53] block">Experience:</span>
                  <span className="font-semibold text-[#26332D]">
                    {viewDetailsTrainer.metadata?.yearsExperience ?? viewDetailsTrainer.metadata?.experienceYears ?? 'N/A'} years
                  </span>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-[#26332D] mb-1">Professional Bio & Coaching Philosophy</h4>
                <p className="bg-[#F4F8F6] p-3 rounded-xl border border-[#DDE7E2] text-[#4A5B53] leading-relaxed">
                  {viewDetailsTrainer.description || viewDetailsTrainer.metadata?.bio || 'No biography statement provided.'}
                </p>
              </div>

              {viewDetailsTrainer.metadata?.rejectionReason && (
                <div>
                  <h4 className="font-bold text-[#26332D] mb-1">Review / Denial Notes</h4>
                  <p className="bg-[#F4F8F6] p-3 rounded-xl border border-[#DDE7E2] text-[#26332D] leading-relaxed">
                    {viewDetailsTrainer.metadata.rejectionReason}
                  </p>
                </div>
              )}

              <div>
                <h4 className="font-bold text-[#26332D] mb-1">Submitted Certifications</h4>
                <div className="space-y-1.5">
                  {normalizeCertifications(viewDetailsTrainer.metadata?.certifications).length > 0 ? (
                    normalizeCertifications(viewDetailsTrainer.metadata?.certifications).map((cert, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-2 p-2 rounded-lg bg-[#EBF7F1] text-[#26332D] text-[11px]"
                      >
                        <ShieldCheck className="w-4 h-4 text-[#159B65] shrink-0" />
                        <span className="font-medium">{cert}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-[#4A5B53]">No certifications recorded.</p>
                  )}
                </div>
              </div>

              <div>
                <h4 className="font-bold text-[#26332D] mb-1">Uploaded Verification Documents</h4>
                {dossierLoading ? (
                  <p className="text-[#4A5B53]">Loading uploaded credentials...</p>
                ) : dossierDocs.length > 0 ? (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {dossierDocs.map((doc) => (
                      <div
                        key={doc.id}
                        className="p-2.5 rounded-lg bg-[#F4F8F6] border border-[#DDE7E2] text-[11px] space-y-0.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#26332D]">{doc.title}</span>
                          <span className="px-2 py-0.5 rounded bg-[#EBF7F1] text-[#159B65] font-semibold uppercase text-[9px]">
                            {doc.status || 'under_review'}
                          </span>
                        </div>
                        <p className="text-[#4A5B53]">
                          {doc.category} · {doc.issuer}
                          {doc.credentialId ? ` · ID: ${doc.credentialId}` : ''}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[#4A5B53]">No verification documents uploaded yet.</p>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-[#DDE7E2] flex items-center justify-end">
              <button
                onClick={() => setViewDetailsTrainer(null)}
                className="px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65]"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Denial / Revocation Reason */}
      {selectedTrainer && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <h3 className="text-sm font-bold text-[#26332D]">
                {selectedTrainer.trainerStatus === 'approved'
                  ? 'Revoke Coach Accreditation'
                  : 'Deny Trainer Application'}
              </h3>
              <button
                onClick={() => setSelectedTrainer(null)}
                className="p-1.5 rounded-lg text-[#4A5B53] hover:text-[#26332D]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleReject} className="py-4 space-y-3.5 text-xs">
              <p className="text-[#4A5B53] leading-relaxed">
                Provide an administrative note detailing why accreditation for{' '}
                <strong className="text-[#26332D]">
                  {selectedTrainer.fullName || selectedTrainer.name}
                </strong>{' '}
                is being {selectedTrainer.trainerStatus === 'approved' ? 'revoked' : 'denied'}. This will be recorded on their file and sent via notification.
              </p>

              <div>
                <label className="font-bold text-[#26332D] block mb-1">Reason *</label>
                <textarea
                  required
                  rows={3}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="e.g. Expired CPR certification, unverified credentials, or non-compliance with platform standards..."
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div className="pt-4 border-t border-[#DDE7E2] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedTrainer(null)}
                  className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#4A5B53]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-xl bg-[#26332D] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50"
                >
                  {actionLoading ? 'Processing...' : 'Confirm Decision'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TrainerApprovalPage;
