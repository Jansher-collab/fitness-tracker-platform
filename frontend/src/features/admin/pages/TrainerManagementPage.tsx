import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminService, AdminUserRecord } from '../../../services/adminService';
import { getErrorMessage } from '../../../utils/errorMessage';
import {
  ShieldCheck,
  Search,
  Plus,
  FileDown,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Eye,
  Edit2,
  Trash2,
  ShieldAlert,
  X,
  Mail,
  UserCheck,
  Award,
  Star,
} from 'lucide-react';

export const TrainerManagementPage: React.FC = () => {
  const [trainers, setTrainers] = useState<AdminUserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modals state
  const [viewTrainer, setViewTrainer] = useState<AdminUserRecord | null>(null);
  const [editTrainer, setEditTrainer] = useState<AdminUserRecord | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteTrainerId, setDeleteTrainerId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Add Trainer form state
  const [newTrainerData, setNewTrainerData] = useState({
    fullName: '',
    email: '',
    password: '',
    title: 'Certified Fitness Specialist',
    description: '',
    trainerStatus: 'approved' as 'approved' | 'pending',
    status: 'active',
  });

  const loadTrainers = () => {
    adminService
      .getTrainers()
      .then((data) => setTrainers(data))
      .catch(() => setToast({ type: 'error', message: 'Failed to retrieve trainer directory.' }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadTrainers();
  }, []);

  const handleCreateTrainer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTrainerData.fullName.trim() || !newTrainerData.email.trim() || !newTrainerData.password) {
      setToast({ type: 'error', message: 'Please complete all required fields.' });
      return;
    }

    setActionLoading(true);
    try {
      await adminService.createUser({
        ...newTrainerData,
        name: newTrainerData.fullName,
        role: 'trainer',
        isEmailVerified: true,
        termsConsent: true,
        privacyConsent: true,
        metadata: {
          bio: newTrainerData.description,
          specialties: ['Strength & Conditioning', 'HIIT'],
          experienceYears: 4,
          rating: 5.0,
          totalClients: 0,
        },
      });
      setToast({ type: 'success', message: 'Coach account provisioned successfully.' });
      setShowAddModal(false);
      setNewTrainerData({
        fullName: '',
        email: '',
        password: '',
        title: 'Certified Fitness Specialist',
        description: '',
        trainerStatus: 'approved',
        status: 'active',
      });
      loadTrainers();
    } catch (err) {
      setToast({ type: 'error', message: getErrorMessage(err, 'Failed to create trainer profile.') });
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateTrainer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTrainer) return;

    setActionLoading(true);
    try {
      const res = await adminService.updateUser(editTrainer._id, {
        fullName: editTrainer.fullName,
        name: editTrainer.fullName,
        email: editTrainer.email,
        status: editTrainer.status,
        trainerStatus: editTrainer.trainerStatus,
        title: editTrainer.title,
        description: editTrainer.description,
      });
      const emailInfo = (res as { emailNotification?: { sent?: boolean; recipient?: string } })?.emailNotification;
      const emailMsg = emailInfo
        ? emailInfo.sent
          ? ` Email sent to ${emailInfo.recipient || editTrainer.email}.`
          : ' (Email delivery unavailable; portal notification logged.)'
        : '';
      setToast({ type: 'success', message: `Trainer details updated successfully.${emailMsg}` });
      setEditTrainer(null);
      loadTrainers();
    } catch (err) {
      setToast({
        type: 'error',
        message: getErrorMessage(err, 'Failed to save trainer details.'),
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleStatus = async (trainer: AdminUserRecord) => {
    const nextStatus = trainer.status === 'suspended' ? 'active' : 'suspended';
    try {
      await adminService.updateUser(trainer._id, { status: nextStatus });
      setTrainers((prev) =>
        prev.map((t) => (t._id === trainer._id ? { ...t, status: nextStatus } : t))
      );
      setToast({
        type: 'success',
        message: `Trainer account ${trainer.email} marked as ${nextStatus}.`,
      });
    } catch {
      setToast({ type: 'error', message: 'Failed to change trainer status.' });
    }
  };

  const handleDeleteTrainer = async () => {
    if (!deleteTrainerId) return;
    setActionLoading(true);
    try {
      await adminService.deleteUser(deleteTrainerId);
      setTrainers((prev) => prev.filter((t) => t._id !== deleteTrainerId));
      setToast({ type: 'success', message: 'Trainer account permanently removed.' });
      setDeleteTrainerId(null);
    } catch {
      setToast({ type: 'error', message: 'Failed to delete trainer.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleExportCSV = () => {
    const exportData = trainers.map((t) => ({
      ID: t._id,
      FullName: t.fullName || t.name,
      Email: t.email,
      Title: t.title || 'Trainer',
      Status: t.status,
      Accreditation: t.trainerStatus || 'approved',
      JoinedDate: t.createdAt ? new Date(t.createdAt).toLocaleDateString() : 'N/A',
    }));
    adminService.exportToCSV('platform-trainers-directory', exportData);
  };

  // Filter & Search
  const filteredTrainers = trainers.filter((t) => {
    const matchesSearch =
      (t.fullName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.title || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'approved' && t.trainerStatus === 'approved') ||
      (statusFilter === 'pending' && t.trainerStatus === 'pending') ||
      (statusFilter === 'rejected' && t.trainerStatus === 'rejected') ||
      (statusFilter === 'suspended' && t.status === 'suspended');

    return matchesSearch && matchesStatus;
  });

  const totalCount = trainers.length;
  const approvedCount = trainers.filter((t) => t.trainerStatus === 'approved').length;
  const pendingCount = trainers.filter((t) => t.trainerStatus === 'pending').length;
  const suspendedCount = trainers.filter((t) => t.status === 'suspended').length;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Toast Alert */}
      {toast && (
        <div
          className={`p-4 rounded-xl text-sm font-medium flex items-center justify-between border ${
            toast.type === 'success'
              ? 'bg-[#EBF7F1] text-[#159B65] border-[#159B65]/30'
              : 'bg-[#EBF7F1] text-[#26332D] border-[#DDE7E2]'
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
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
          <h1 className="text-2xl font-bold tracking-tight text-[#26332D]">Trainer Management</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Manage accredited fitness coaches, specialties, credentials and active training rosters.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            to="/admin/trainer-approval"
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-white text-[#26332D] text-xs font-semibold hover:bg-[#F4F8F6] transition shadow-sm relative"
          >
            <UserCheck className="w-4 h-4 text-[#159B65]" />
            <span>Accreditation Queue</span>
            {pendingCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-[#159B65] text-white font-bold">
                {pendingCount}
              </span>
            )}
          </Link>
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-white text-[#26332D] text-xs font-semibold hover:bg-[#F4F8F6] transition shadow-sm"
          >
            <FileDown className="w-4 h-4 text-[#4A5B53]" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65] transition shadow-sm"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Provision Coach</span>
          </button>
        </div>
      </div>

      {/* KPI Metric Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Total Coaches</div>
            <div className="text-2xl font-bold text-[#26332D] mt-0.5">{totalCount}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Accredited Active</div>
            <div className="text-2xl font-bold text-[#159B65] mt-0.5">{approvedCount}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Pending Review</div>
            <div className="text-2xl font-bold text-[#159B65] mt-0.5">{pendingCount}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#26332D] flex items-center justify-center font-bold">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Suspended</div>
            <div className="text-2xl font-bold text-[#26332D] mt-0.5">{suspendedCount}</div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-[#4A5B53] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by coach name, email, certification..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-[#DDE7E2] focus:border-[#159B65] focus:outline-none placeholder:text-[#26332D]"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="flex items-center gap-1.5 p-1 bg-[#F4F8F6] rounded-xl border border-[#DDE7E2] w-full md:w-auto overflow-x-auto">
            {['all', 'approved', 'pending', 'suspended'].map((tab) => (
              <button
                key={tab}
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition whitespace-nowrap ${
                  statusFilter === tab
                    ? 'bg-white text-[#159B65] shadow-xs'
                    : 'text-[#4A5B53] hover:text-[#26332D]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <button
            onClick={loadTrainers}
            className="p-2 rounded-xl border border-[#DDE7E2] hover:bg-[#F4F8F6] text-[#4A5B53] transition"
            title="Reload directory"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Main Trainers Directory Table */}
      <div className="bg-white rounded-2xl border border-[#DDE7E2] shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <RefreshCw className="w-8 h-8 text-[#159B65] animate-spin mx-auto mb-2" />
            <p className="text-xs text-[#4A5B53] font-medium">Synchronizing coach roster...</p>
          </div>
        ) : filteredTrainers.length === 0 ? (
          <div className="p-12 text-center">
            <ShieldCheck className="w-12 h-12 text-[#26332D] mx-auto mb-3" />
            <h3 className="text-sm font-bold text-[#26332D]">No trainers matching query</h3>
            <p className="text-xs text-[#4A5B53] mt-1 max-w-sm mx-auto">
              No fitness coaches match the current filter or search criteria.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DDE7E2] bg-[#F4F8F6]/60">
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider">Coach Profile</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider">Title / Specialty</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider">Accreditation</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider">Account Status</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider">Joined Date</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE7E2] text-xs">
                {filteredTrainers.map((trainer) => (
                  <tr key={trainer._id} className="hover:bg-[#F4F8F6]/50 transition">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-[#159B65]/10 text-[#159B65] font-bold flex items-center justify-center shrink-0">
                          {trainer.fullName?.charAt(0) || trainer.name?.charAt(0) || 'C'}
                        </div>
                        <div>
                          <div className="font-semibold text-[#26332D]">
                            {trainer.fullName || trainer.name || 'Unnamed Coach'}
                          </div>
                          <div className="text-[11px] text-[#4A5B53] flex items-center gap-1">
                            <Mail className="w-3 h-3" />
                            {trainer.email}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#26332D]">
                        {trainer.title || 'Personal Trainer'}
                      </div>
                      <div className="text-[11px] text-[#4A5B53]">
                        {trainer.metadata?.specialties?.join(', ') || 'General Fitness, Conditioning'}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                          trainer.trainerStatus === 'approved'
                            ? 'bg-[#EBF7F1] text-[#159B65] border border-[#159B65]/20'
                            : trainer.trainerStatus === 'pending'
                            ? 'bg-[#EBF7F1] text-[#159B65] border border-[#DDE7E2]'
                            : 'bg-[#EBF7F1] text-[#26332D] border border-[#DDE7E2]'
                        }`}
                      >
                        {trainer.trainerStatus === 'approved' ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : trainer.trainerStatus === 'pending' ? (
                          <AlertCircle className="w-3 h-3" />
                        ) : (
                          <XCircle className="w-3 h-3" />
                        )}
                        <span className="capitalize">{trainer.trainerStatus || 'approved'}</span>
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                          trainer.status === 'active'
                            ? 'bg-[#EBF7F1] text-[#159B65]'
                            : 'bg-[#EBF7F1] text-[#26332D]'
                        }`}
                      >
                        {trainer.status}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-[#4A5B53]">
                      {trainer.createdAt ? new Date(trainer.createdAt).toLocaleDateString() : 'N/A'}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setViewTrainer(trainer)}
                          className="p-1.5 rounded-lg border border-[#DDE7E2] hover:bg-[#F4F8F6] text-[#4A5B53] transition"
                          title="View Profile Details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setEditTrainer(trainer)}
                          className="p-1.5 rounded-lg border border-[#DDE7E2] hover:bg-[#F4F8F6] text-[#4A5B53] transition"
                          title="Edit Coach Details"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleToggleStatus(trainer)}
                          className={`p-1.5 rounded-lg border transition ${
                            trainer.status === 'suspended'
                              ? 'border-[#DDE7E2] text-[#159B65] hover:bg-[#EBF7F1]'
                              : 'border-[#DDE7E2] text-[#159B65] hover:bg-[#EBF7F1]'
                          }`}
                          title={trainer.status === 'suspended' ? 'Reactivate Coach' : 'Suspend Coach'}
                        >
                          <ShieldAlert className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteTrainerId(trainer._id)}
                          className="p-1.5 rounded-lg border border-[#DDE7E2] text-[#26332D] hover:bg-[#EBF7F1] transition"
                          title="Purge Coach"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: View Coach Profile */}
      {viewTrainer && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-lg w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-[#DDE7E2]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#EBF7F1] text-[#159B65] font-bold flex items-center justify-center">
                  {viewTrainer.fullName?.charAt(0) || 'C'}
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#26332D]">
                    {viewTrainer.fullName || viewTrainer.name || 'Coach Profile'}
                  </h3>
                  <p className="text-xs text-[#4A5B53]">{viewTrainer.email}</p>
                </div>
              </div>
              <button
                onClick={() => setViewTrainer(null)}
                className="p-1.5 rounded-lg text-[#26332D] hover:text-[#26332D]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-[#F4F8F6] p-3 rounded-xl border border-[#DDE7E2]">
                <div>
                  <span className="text-[#4A5B53] font-medium block">Title / Designation</span>
                  <span className="font-bold text-[#26332D]">{viewTrainer.title || 'Personal Trainer'}</span>
                </div>
                <div>
                  <span className="text-[#4A5B53] font-medium block">Accreditation</span>
                  <span className="font-bold capitalize text-[#159B65]">
                    {viewTrainer.trainerStatus || 'approved'}
                  </span>
                </div>
                <div>
                  <span className="text-[#4A5B53] font-medium block">Account Status</span>
                  <span className="font-bold uppercase text-[#26332D]">{viewTrainer.status}</span>
                </div>
                <div>
                  <span className="text-[#4A5B53] font-medium block">Rating</span>
                  <span className="font-bold text-[#159B65] flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-[#159B65]" />
                    {viewTrainer.metadata?.rating || '4.9'} / 5.0
                  </span>
                </div>
              </div>

              <div>
                <span className="text-[#4A5B53] font-medium block mb-1">Biography & Credentials</span>
                <p className="text-[#26332D] bg-[#F4F8F6] p-3 rounded-xl border border-[#DDE7E2] leading-relaxed">
                  {viewTrainer.description || viewTrainer.metadata?.bio || 'Certified fitness trainer specializing in body transformation, strength training and athletic conditioning.'}
                </p>
              </div>

              <div>
                <span className="text-[#4A5B53] font-medium block mb-1">Specialties</span>
                <div className="flex flex-wrap gap-1.5">
                  {(viewTrainer.metadata?.specialties || ['Strength Training', 'HIIT', 'Hypertrophy']).map(
                    (spec: string, i: number) => (
                      <span
                        key={i}
                        className="px-2 py-1 rounded-lg bg-[#EBF7F1] text-[#159B65] font-semibold text-[11px]"
                      >
                        {spec}
                      </span>
                    )
                  )}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#DDE7E2] flex items-center justify-end">
              <button
                onClick={() => setViewTrainer(null)}
                className="px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Edit Coach Profile */}
      {editTrainer && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-md w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-[#DDE7E2]">
              <h3 className="text-sm font-bold text-[#26332D]">Edit Coach Credentials</h3>
              <button
                onClick={() => setEditTrainer(null)}
                className="p-1.5 rounded-lg text-[#26332D] hover:text-[#26332D]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateTrainer} className="py-4 space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-[#26332D] block mb-1">Full Name</label>
                <input
                  type="text"
                  value={editTrainer.fullName || editTrainer.name || ''}
                  onChange={(e) =>
                    setEditTrainer({ ...editTrainer, fullName: e.target.value, name: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-[#26332D] block mb-1">Email Address</label>
                <input
                  type="email"
                  value={editTrainer.email}
                  onChange={(e) => setEditTrainer({ ...editTrainer, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-[#26332D] block mb-1">Title / Designation</label>
                <input
                  type="text"
                  value={editTrainer.title || ''}
                  onChange={(e) => setEditTrainer({ ...editTrainer, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Accreditation</label>
                  <select
                    value={editTrainer.trainerStatus || 'approved'}
                    onChange={(e) =>
                      setEditTrainer({
                        ...editTrainer,
                        trainerStatus: e.target.value as AdminUserRecord['trainerStatus'],
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  >
                    <option value="approved">Approved</option>
                    <option value="pending">Pending</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Status</label>
                  <select
                    value={editTrainer.status}
                    onChange={(e) => setEditTrainer({ ...editTrainer, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  >
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-[#26332D] block mb-1">Bio / Profile Description</label>
                <textarea
                  rows={3}
                  value={editTrainer.description || ''}
                  onChange={(e) => setEditTrainer({ ...editTrainer, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div className="pt-4 border-t border-[#DDE7E2] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditTrainer(null)}
                  className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#4A5B53]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65] disabled:opacity-50"
                >
                  {actionLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Provision Coach */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-md w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-[#DDE7E2]">
              <h3 className="text-sm font-bold text-[#26332D]">Provision New Coach Account</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-lg text-[#26332D] hover:text-[#26332D]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTrainer} className="py-4 space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-[#26332D] block mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Coach Jordan Lee"
                  value={newTrainerData.fullName}
                  onChange={(e) =>
                    setNewTrainerData({ ...newTrainerData, fullName: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-[#26332D] block mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="coach@fitnessplatform.local"
                  value={newTrainerData.email}
                  onChange={(e) =>
                    setNewTrainerData({ ...newTrainerData, email: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-[#26332D] block mb-1">Temporary Password *</label>
                <input
                  type="password"
                  required
                  placeholder="Min 8 characters"
                  value={newTrainerData.password}
                  onChange={(e) =>
                    setNewTrainerData({ ...newTrainerData, password: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-[#26332D] block mb-1">Designation</label>
                <input
                  type="text"
                  value={newTrainerData.title}
                  onChange={(e) =>
                    setNewTrainerData({ ...newTrainerData, title: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-[#26332D] block mb-1">Initial Bio / Certifications</label>
                <textarea
                  rows={2}
                  placeholder="NASM Certified Master Trainer, 6+ years experience..."
                  value={newTrainerData.description}
                  onChange={(e) =>
                    setNewTrainerData({ ...newTrainerData, description: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div className="pt-4 border-t border-[#DDE7E2] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#4A5B53]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65] disabled:opacity-50"
                >
                  {actionLoading ? 'Provisioning...' : 'Provision Coach'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal: Delete Coach */}
      {deleteTrainerId && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-sm w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="w-10 h-10 rounded-full bg-[#EBF7F1] text-[#26332D] flex items-center justify-center mb-3">
              <AlertCircle className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-[#26332D]">Purge Coach Account?</h3>
            <p className="text-xs text-[#4A5B53] mt-1 leading-relaxed">
              This action cannot be undone. Associated workout plans, scheduled appointments, and credentials will be removed.
            </p>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                onClick={() => setDeleteTrainerId(null)}
                className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#4A5B53]"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteTrainer}
                disabled={actionLoading}
                className="px-4 py-2 rounded-xl bg-[#26332D] text-white text-xs font-semibold hover:bg-[#26332D] disabled:opacity-50"
              >
                {actionLoading ? 'Deleting...' : 'Confirm Purge'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TrainerManagementPage;
