import React, { useState, useEffect } from 'react';
import { adminService, AdminUserRecord } from '../../../services/adminService';
import { useAuthStore } from '../../../store/authStore';
import { getErrorMessage } from '../../../utils/errorMessage';
import {
  Users,
  Search,
  Filter,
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
  ShieldCheck,
  X,
  Mail,
} from 'lucide-react';

export const UserManagementPage: React.FC = () => {
  const { user: currentUser } = useAuthStore();
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modals state
  const [viewUser, setViewUser] = useState<AdminUserRecord | null>(null);
  const [editUser, setEditUser] = useState<AdminUserRecord | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteUserId, setDeleteUserId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Add user form state
  const [newUserData, setNewUserData] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'user' as 'user' | 'trainer' | 'admin',
    gender: 'prefer_not_to_say',
    fitnessLevel: 'beginner',
    status: 'active',
  });

  const adminCount = users.filter((u) => u.role === 'admin').length;

  const isProtectedAdmin = (target: AdminUserRecord): boolean => {
    if (target.role !== 'admin') return false;
    if (currentUser && currentUser.email && target.email?.toLowerCase() === currentUser.email.toLowerCase()) {
      return true;
    }
    return adminCount <= 1;
  };

  const loadUsers = () => {
    adminService
      .getUsers({ limit: 200 })
      .then((data) => {
        setUsers(data);
      })
      .catch(() => {
        setToast({ type: 'error', message: 'Failed to retrieve platform user accounts.' });
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserData.fullName.trim() || !newUserData.email.trim() || !newUserData.password) {
      setToast({ type: 'error', message: 'Please provide required user details.' });
      return;
    }

    setActionLoading(true);
    try {
      await adminService.createUser({
        ...newUserData,
        name: newUserData.fullName,
        trainerStatus: newUserData.role === 'trainer' ? 'pending' : undefined,
        status: newUserData.role === 'trainer' ? 'pending' : newUserData.status,
        isEmailVerified: true,
        termsConsent: true,
        privacyConsent: true,
      });
      setToast({
        type: 'success',
        message:
          newUserData.role === 'trainer'
            ? 'Trainer account provisioned and queued for accreditation approval.'
            : 'Platform account provisioned successfully.',
      });
      setShowAddModal(false);
      setNewUserData({
        fullName: '',
        email: '',
        password: '',
        role: 'user',
        gender: 'prefer_not_to_say',
        fitnessLevel: 'beginner',
        status: 'active',
      });
      loadUsers();
    } catch (err: unknown) {
      setToast({ type: 'error', message: getErrorMessage(err, 'Failed to create user account.') });
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUser) return;

    setActionLoading(true);
    try {
      const updated = await adminService.updateUser(editUser._id, {
        fullName: editUser.fullName,
        name: editUser.fullName,
        email: editUser.email,
        role: editUser.role,
        status: editUser.status,
        fitnessLevel: editUser.fitnessLevel,
      });
      setToast({
        type: 'success',
        message:
          updated?.role === 'trainer' && updated?.trainerStatus === 'pending'
            ? 'Account updated and queued for Trainer Accreditation review.'
            : 'Account profile updated successfully.',
      });
      setEditUser(null);
      loadUsers();
    } catch (err: unknown) {
      setToast({ type: 'error', message: getErrorMessage(err, 'Failed to update user record.') });
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleSuspend = async (user: AdminUserRecord) => {
    if (isProtectedAdmin(user)) {
      setToast({
        type: 'error',
        message: 'Protected administrator accounts cannot be suspended.',
      });
      return;
    }
    const nextStatus = user.status === 'suspended' ? 'active' : 'suspended';
    try {
      await adminService.updateUser(user._id, { status: nextStatus });
      setUsers((prev) =>
        prev.map((u) => (u._id === user._id ? { ...u, status: nextStatus } : u))
      );
      setToast({
        type: 'success',
        message: `Account ${user.email} marked as ${nextStatus}.`,
      });
    } catch (err: unknown) {
      setToast({
        type: 'error',
        message: getErrorMessage(err, 'Failed to update account status.'),
      });
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteUserId) return;
    setActionLoading(true);
    try {
      await adminService.deleteUser(deleteUserId);
      setUsers((prev) => prev.filter((u) => u._id !== deleteUserId));
      setToast({ type: 'success', message: 'Account permanently purged.' });
      setDeleteUserId(null);
    } catch (err: unknown) {
      setToast({
        type: 'error',
        message: getErrorMessage(err, 'Failed to delete user account.'),
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleExportCSV = () => {
    const exportData = filteredUsers.map((u) => ({
      ID: u._id,
      FullName: u.fullName || u.name,
      Email: u.email,
      Role: u.role,
      Status: u.status,
      EmailVerified: u.isEmailVerified ? 'Yes' : 'No',
      FitnessLevel: u.fitnessLevel || 'beginner',
      JoinedDate: u.createdAt ? new Date(u.createdAt).toLocaleDateString() : 'N/A',
    }));
    adminService.exportToCSV('platform-users-directory', exportData);
  };

  // Combined Role + Status + Search Filter Logic
  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      (u.fullName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const matchesStatus = statusFilter === 'all' || u.status === statusFilter;
    return matchesSearch && matchesRole && matchesStatus;
  });

  const totalCount = users.length;
  const activeCount = users.filter((u) => u.status === 'active').length;
  const suspendedCount = users.filter((u) => u.status === 'suspended').length;
  const verifiedCount = users.filter((u) => u.isEmailVerified === true).length;
  const verificationRate = totalCount > 0 ? Math.round((verifiedCount / totalCount) * 100) : 0;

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
          <button
            onClick={() => setToast(null)}
            className="text-xs font-bold hover:opacity-80 px-2 py-0.5"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Header Bar */}
      <div className="bg-white rounded-2xl border border-[#DDE7E2] p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-black text-[#26332D] tracking-tight">
              Platform User Directory
            </h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#EBF7F1] text-[#159B65]">
              {totalCount} Total Accounts
            </span>
          </div>
          <p className="text-xs text-[#4A5B53] mt-1">
            Search, assign roles, moderate access standing, and audit verification across athletes, trainers, and administrators.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#4A5B53] bg-[#F4F8F6] border border-[#DDE7E2] hover:bg-[#EBF7F1] hover:text-[#159B65] transition-colors"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-[#159B65] hover:bg-[#159B65] shadow-sm transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Provision Account</span>
          </button>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-[#DDE7E2] p-4 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-[#4A5B53] uppercase">Active Accounts</span>
            <p className="text-xl font-black text-[#26332D] mt-0.5">{activeCount}</p>
          </div>
          <div className="w-8 h-8 rounded-lg bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#DDE7E2] p-4 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-[#4A5B53] uppercase">Suspended Accounts</span>
            <p className="text-xl font-black text-[#26332D] mt-0.5">{suspendedCount}</p>
          </div>
          <div className="w-8 h-8 rounded-lg bg-[#F4F8F6] text-[#26332D] border border-[#DDE7E2] flex items-center justify-center">
            <XCircle className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#DDE7E2] p-4 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-[#4A5B53] uppercase">Email Verification</span>
            <p className="text-xl font-black text-[#26332D] mt-0.5">
              {verificationRate}%{' '}
              <span className="text-xs font-medium text-[#4A5B53]">
                ({verifiedCount}/{totalCount})
              </span>
            </p>
          </div>
          <div className="w-8 h-8 rounded-lg bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
            <Mail className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-[#DDE7E2] p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#4A5B53]" />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#DDE7E2] text-xs text-[#26332D] focus:outline-none focus:border-[#159B65] transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <Filter className="w-3.5 h-3.5 text-[#4A5B53]" />
          <select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#4A5B53] focus:outline-none focus:border-[#159B65]"
          >
            <option value="all">All Roles</option>
            <option value="user">Athletes (User)</option>
            <option value="trainer">Trainers</option>
            <option value="admin">Administrators</option>
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#4A5B53] focus:outline-none focus:border-[#159B65]"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="suspended">Suspended</option>
            <option value="rejected">Rejected</option>
          </select>

          <button
            onClick={loadUsers}
            className="p-2 rounded-xl border border-[#DDE7E2] text-[#4A5B53] hover:bg-[#F4F8F6] transition-colors"
            title="Refresh List"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-2xl border border-[#DDE7E2] shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16">
            <RefreshCw className="w-6 h-6 text-[#159B65] animate-spin mb-2" />
            <p className="text-xs text-[#4A5B53]">Loading user accounts...</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="text-center py-16 px-4">
            <Users className="w-10 h-10 text-[#DDE7E2] mx-auto mb-3" />
            <h3 className="text-sm font-bold text-[#26332D]">No Accounts Found</h3>
            <p className="text-xs text-[#4A5B53] mt-1">Try adjusting your search query, role, or status filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F4F8F6] border-b border-[#DDE7E2] text-[#4A5B53] uppercase font-bold text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-4">Account Profile</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Fitness / Accreditation</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Joined Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE7E2]">
                {filteredUsers.map((u) => {
                  const protectedAdmin = isProtectedAdmin(u);
                  return (
                    <tr key={u._id} className="hover:bg-[#F4F8F6]/60 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-[#EBF7F1] text-[#159B65] font-bold flex items-center justify-center shrink-0 overflow-hidden">
                            {u.avatar ? (
                              <img src={u.avatar} alt="" className="w-full h-full object-cover" />
                            ) : (
                              (u.fullName || u.name || 'U').charAt(0).toUpperCase()
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-[#26332D] truncate">
                              {u.fullName || u.name || 'Unnamed User'}
                            </p>
                            <p className="text-[11px] text-[#4A5B53] truncate">{u.email}</p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold capitalize whitespace-nowrap ${
                            u.role === 'admin'
                              ? 'bg-[#26332D] text-white'
                              : u.role === 'trainer'
                              ? 'bg-[#EBF7F1] text-[#159B65] border border-[#159B65]/20'
                              : 'bg-[#F4F8F6] text-[#26332D] border border-[#DDE7E2]'
                          }`}
                        >
                          {u.role === 'admin' && <ShieldCheck className="w-3 h-3" />}
                          {u.role}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        {u.role === 'trainer' ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-[#F4F8F6] border border-[#DDE7E2] text-[#26332D] capitalize whitespace-nowrap">
                            Trainer: {u.trainerStatus || 'pending'}
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-[#F4F8F6] border border-[#DDE7E2] text-[#26332D] capitalize whitespace-nowrap">
                            {u.fitnessLevel || 'Standard'}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold capitalize whitespace-nowrap ${
                            u.status === 'active'
                              ? 'bg-[#EBF7F1] text-[#159B65]'
                              : 'bg-[#F4F8F6] text-[#26332D] border border-[#DDE7E2]'
                          }`}
                        >
                          {u.status || 'active'}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-[#4A5B53] whitespace-nowrap">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : 'N/A'}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setViewUser(u)}
                            className="p-1.5 rounded-lg text-[#4A5B53] hover:text-[#159B65] hover:bg-[#EBF7F1] transition-colors"
                            title="View Details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setEditUser(u)}
                            className="p-1.5 rounded-lg text-[#4A5B53] hover:text-[#159B65] hover:bg-[#EBF7F1] transition-colors"
                            title="Edit Profile & Role"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleToggleSuspend(u)}
                            disabled={protectedAdmin}
                            className={`p-1.5 rounded-lg transition-colors ${
                              protectedAdmin
                                ? 'text-[#DDE7E2] cursor-not-allowed'
                                : 'text-[#4A5B53] hover:text-[#26332D] hover:bg-[#F4F8F6]'
                            }`}
                            title={
                              protectedAdmin
                                ? 'Protected Administrator Account'
                                : u.status === 'suspended'
                                ? 'Reactivate User'
                                : 'Suspend User'
                            }
                          >
                            <ShieldAlert className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => !protectedAdmin && setDeleteUserId(u._id)}
                            disabled={protectedAdmin}
                            className={`p-1.5 rounded-lg transition-colors ${
                              protectedAdmin
                                ? 'text-[#DDE7E2] cursor-not-allowed'
                                : 'text-[#4A5B53] hover:text-[#26332D] hover:bg-[#F4F8F6]'
                            }`}
                            title={protectedAdmin ? 'Protected Administrator Account' : 'Delete Account'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: View User Details */}
      {viewUser && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <h3 className="text-base font-bold text-[#26332D]">Account Profile Card</h3>
              <button onClick={() => setViewUser(null)} className="p-1 text-[#4A5B53] hover:text-[#26332D]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-[#EBF7F1] text-[#159B65] font-bold text-base flex items-center justify-center overflow-hidden">
                  {viewUser.avatar ? (
                    <img src={viewUser.avatar} alt="" className="w-full h-full object-cover" />
                  ) : (
                    (viewUser.fullName || 'A').charAt(0)
                  )}
                </div>
                <div>
                  <h4 className="font-bold text-sm text-[#26332D]">{viewUser.fullName || viewUser.name}</h4>
                  <p className="text-[#4A5B53]">{viewUser.email}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#DDE7E2]">
                <div className="p-2.5 rounded-xl bg-[#F4F8F6]">
                  <span className="text-[10px] text-[#4A5B53] font-bold uppercase block">Role</span>
                  <span className="font-bold text-[#26332D] capitalize">{viewUser.role}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F4F8F6]">
                  <span className="text-[10px] text-[#4A5B53] font-bold uppercase block">Status</span>
                  <span className="font-bold text-[#159B65] capitalize">{viewUser.status}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F4F8F6]">
                  <span className="text-[10px] text-[#4A5B53] font-bold uppercase block">Email Verified</span>
                  <span className="font-bold text-[#26332D]">{viewUser.isEmailVerified ? 'Verified' : 'Unverified'}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F4F8F6]">
                  <span className="text-[10px] text-[#4A5B53] font-bold uppercase block">Fitness Level</span>
                  <span className="font-bold text-[#26332D] capitalize">{viewUser.fitnessLevel || 'N/A'}</span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-3 border-t border-[#DDE7E2] flex justify-end">
              <button
                onClick={() => setViewUser(null)}
                className="px-4 py-2 rounded-xl bg-[#26332D] text-white text-xs font-semibold hover:opacity-90"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Edit User & Role */}
      {editUser && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleUpdateUser} className="bg-white rounded-2xl border border-[#DDE7E2] max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <h3 className="text-base font-bold text-[#26332D]">Edit Account & Role</h3>
              <button type="button" onClick={() => setEditUser(null)} className="p-1 text-[#4A5B53] hover:text-[#26332D]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-[#26332D] block mb-1">Full Name</label>
                <input
                  type="text"
                  value={editUser.fullName || editUser.name || ''}
                  onChange={(e) => setEditUser({ ...editUser, fullName: e.target.value, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-[#26332D] block mb-1">Email Address</label>
                <input
                  type="email"
                  value={editUser.email}
                  onChange={(e) => setEditUser({ ...editUser, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Assigned Role</label>
                  <select
                    value={editUser.role}
                    disabled={isProtectedAdmin(editUser)}
                    onChange={(e) => setEditUser({ ...editUser, role: e.target.value as 'user' | 'trainer' | 'admin' })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none disabled:bg-[#F4F8F6]"
                  >
                    <option value="user">User (Athlete)</option>
                    <option value="trainer">Trainer</option>
                    {editUser.role === 'admin' && <option value="admin">Administrator</option>}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Account Standing</label>
                  <select
                    value={editUser.status}
                    disabled={isProtectedAdmin(editUser)}
                    onChange={(e) => setEditUser({ ...editUser, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none disabled:bg-[#F4F8F6]"
                  >
                    <option value="active">Active Standing</option>
                    <option value="pending">Pending</option>
                    <option value="suspended">Suspended Access</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              {editUser.role === 'trainer' && (
                <div className="p-2.5 rounded-xl bg-[#EBF7F1] border border-[#159B65]/20 text-[11px] text-[#26332D]">
                  Assigning the <strong>Trainer</strong> role creates a linked trainer dossier and places the account in <strong>pending accreditation</strong> until approved.
                </div>
              )}

              {isProtectedAdmin(editUser) && (
                <div className="p-2.5 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] text-[11px] text-[#4A5B53]">
                  Protected administrator role and active status cannot be revoked.
                </div>
              )}

              <div>
                <label className="font-bold text-[#26332D] block mb-1">Fitness Level</label>
                <select
                  value={editUser.fitnessLevel || 'beginner'}
                  onChange={(e) => setEditUser({ ...editUser, fitnessLevel: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                  <option value="athlete">Elite Athlete</option>
                </select>
              </div>
            </div>

            <div className="pt-4 border-t border-[#DDE7E2] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditUser(null)}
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
      )}

      {/* Modal: Provision New Account */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleCreateUser} className="bg-white rounded-2xl border border-[#DDE7E2] max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <h3 className="text-base font-bold text-[#26332D]">Provision Platform Account</h3>
              <button type="button" onClick={() => setShowAddModal(false)} className="p-1 text-[#4A5B53] hover:text-[#26332D]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-[#26332D] block mb-1">Full Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Jordan Hayes"
                  value={newUserData.fullName}
                  onChange={(e) => setNewUserData({ ...newUserData, fullName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-[#26332D] block mb-1">Email Address *</label>
                <input
                  type="email"
                  placeholder="e.g. jordan.hayes@example.com"
                  value={newUserData.email}
                  onChange={(e) => setNewUserData({ ...newUserData, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-[#26332D] block mb-1">Temporary Password *</label>
                <input
                  type="password"
                  placeholder="Password123!"
                  value={newUserData.password}
                  onChange={(e) => setNewUserData({ ...newUserData, password: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Role</label>
                  <select
                    value={newUserData.role}
                    onChange={(e) =>
                      setNewUserData({ ...newUserData, role: e.target.value as 'user' | 'trainer' })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  >
                    <option value="user">User (Athlete)</option>
                    <option value="trainer">Trainer</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Fitness Level</label>
                  <select
                    value={newUserData.fitnessLevel}
                    onChange={(e) => setNewUserData({ ...newUserData, fitnessLevel: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                    <option value="athlete">Elite Athlete</option>
                  </select>
                </div>
              </div>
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
                {actionLoading ? 'Creating...' : 'Provision Account'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirmation Modal: Delete User */}
      {deleteUserId && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-sm w-full p-6 shadow-xl">
            <div className="w-10 h-10 rounded-full bg-[#F4F8F6] text-[#26332D] border border-[#DDE7E2] flex items-center justify-center mb-3">
              <AlertCircle className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-[#26332D]">Permanently Delete Account?</h3>
            <p className="text-xs text-[#4A5B53] mt-1 leading-relaxed">
              This action cannot be undone. All associated profile and activity records for this account will be permanently erased.
            </p>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                onClick={() => setDeleteUserId(null)}
                className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#4A5B53]"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteUser}
                disabled={actionLoading}
                className="px-4 py-2 rounded-xl bg-[#26332D] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50"
              >
                {actionLoading ? 'Purging...' : 'Delete Account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagementPage;
