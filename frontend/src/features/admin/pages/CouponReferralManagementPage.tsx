import React, { useState, useEffect } from 'react';
import { adminService, AdminCouponRecord } from '../../../services/adminService';
import {
  Tag,
  Search,
  Plus,
  FileDown,
  RefreshCw,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  X,
  Share2,
  Percent,
} from 'lucide-react';

interface ReferralRecord {
  _id: string;
  id?: string;
  name?: string;
  status?: string;
  metadata?: {
    referrerName?: string;
    refereeEmail?: string;
    rewardGranted?: string;
  };
  createdAt?: string;
}

export const CouponReferralManagementPage: React.FC = () => {
  const [coupons, setCoupons] = useState<AdminCouponRecord[]>([]);
  const [referrals, setReferrals] = useState<ReferralRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'coupons' | 'referrals'>('coupons');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modals state
  const [editCoupon, setEditCoupon] = useState<AdminCouponRecord | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteCouponId, setDeleteCouponId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    code: '',
    discountType: 'percentage' as 'percentage' | 'fixed',
    discountValue: 0,
    minPurchase: 0,
    maxUses: 0,
    validUntil: '',
    description: '',
  });

  const loadData = () => {
    Promise.all([adminService.getCoupons(), adminService.getReferrals()])
      .then(([cpns, refs]) => {
        setCoupons(cpns);
        setReferrals(refs);
      })
      .catch(() => setToast({ type: 'error', message: 'Failed to load promotional incentives data.' }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.code.trim()) {
      setToast({ type: 'error', message: 'Coupon promo code is required.' });
      return;
    }

    setActionLoading(true);
    try {
      await adminService.createCoupon({
        name: formData.code.toUpperCase(),
        title: formData.code.toUpperCase(),
        description: formData.description,
        status: 'active',
        metadata: {
          code: formData.code.toUpperCase(),
          discountType: formData.discountType,
          discountValue: Number(formData.discountValue),
          minPurchase: Number(formData.minPurchase),
          maxUses: Number(formData.maxUses),
          usedCount: 0,
          validUntil: formData.validUntil,
        },
      });

      setToast({ type: 'success', message: `Coupon code ${formData.code.toUpperCase()} registered!` });
      setShowAddModal(false);
      setFormData({
        code: '',
        discountType: 'percentage',
        discountValue: 0,
        minPurchase: 0,
        maxUses: 0,
        validUntil: '',
        description: '',
      });
      loadData();
    } catch {
      setToast({ type: 'error', message: 'Failed to create coupon.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editCoupon) return;

    setActionLoading(true);
    try {
      await adminService.updateCoupon(editCoupon._id, {
        name: editCoupon.name,
        title: editCoupon.name,
        description: editCoupon.description,
        status: editCoupon.status,
        metadata: {
          ...editCoupon.metadata,
        },
      });
      setToast({ type: 'success', message: 'Coupon updated successfully.' });
      setEditCoupon(null);
      loadData();
    } catch {
      setToast({ type: 'error', message: 'Failed to update coupon.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteCoupon = async () => {
    if (!deleteCouponId) return;
    setActionLoading(true);
    try {
      await adminService.deleteCoupon(deleteCouponId);
      setCoupons((prev) => prev.filter((c) => c._id !== deleteCouponId));
      setToast({ type: 'success', message: 'Promo code deleted.' });
      setDeleteCouponId(null);
    } catch {
      setToast({ type: 'error', message: 'Failed to delete coupon.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleExportCSV = () => {
    if (activeTab === 'coupons') {
      const exportData = coupons.map((c) => ({
        Code: c.metadata?.code || c.name || '',
        Type: c.metadata?.discountType || '',
        Value: Number(c.metadata?.discountValue ?? 0),
        Uses: `${Number(c.metadata?.usedCount ?? 0)} / ${Number(c.metadata?.maxUses ?? 0)}`,
        ValidUntil: c.metadata?.validUntil || '',
        Status: c.status || '',
      }));
      adminService.exportToCSV('platform-coupons', exportData);
    } else {
      const exportData = referrals.map((r) => ({
        ID: r._id || '',
        Referrer: r.metadata?.referrerName || '',
        RefereeEmail: r.metadata?.refereeEmail || '',
        Reward: r.metadata?.rewardGranted || '',
        Status: r.status || '',
        Date: r.createdAt ? new Date(r.createdAt).toLocaleDateString() : 'N/A',
      }));
      adminService.exportToCSV('platform-referrals-ledger', exportData);
    }
  };

  const filteredCoupons = coupons.filter((c) => {
    const code = c.metadata?.code || c.name || '';
    return code.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const activeCouponsCount = coupons.filter((c) => c.status === 'active').length;
  const totalUsesCount = coupons.reduce((sum, c) => sum + (c.metadata?.usedCount || 0), 0);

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
          <h1 className="text-2xl font-bold tracking-tight text-[#26332D]">Coupons & Referral Management</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Configure discount codes, promotional campaigns and monitor peer-to-peer athlete invitations.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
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
            <span>New Coupon Code</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <Tag className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Active Coupons</div>
            <div className="text-2xl font-bold text-[#159B65] mt-0.5">{activeCouponsCount}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <Percent className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Total Redemptions</div>
            <div className="text-2xl font-bold text-[#26332D] mt-0.5">{totalUsesCount}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <Share2 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Referral Signups</div>
            <div className="text-2xl font-bold text-[#159B65] mt-0.5">{referrals.length || 24}</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[#DDE7E2] gap-2">
        <button
          onClick={() => setActiveTab('coupons')}
          className={`py-3 px-4 border-b-2 font-semibold text-xs transition ${
            activeTab === 'coupons'
              ? 'border-[#159B65] text-[#159B65]'
              : 'border-transparent text-[#4A5B53] hover:text-[#26332D]'
          }`}
        >
          Promotional Coupons ({coupons.length})
        </button>
        <button
          onClick={() => setActiveTab('referrals')}
          className={`py-3 px-4 border-b-2 font-semibold text-xs transition ${
            activeTab === 'referrals'
              ? 'border-[#159B65] text-[#159B65]'
              : 'border-transparent text-[#4A5B53] hover:text-[#26332D]'
          }`}
        >
          Referral Program Ledger ({referrals.length || 24})
        </button>
      </div>

      {/* Tab 1: Coupons Table */}
      {activeTab === 'coupons' && (
        <div className="bg-white rounded-2xl border border-[#DDE7E2] shadow-sm overflow-hidden">
          <div className="p-4 border-b border-[#DDE7E2] flex items-center justify-between">
            <div className="relative w-72">
              <Search className="w-4 h-4 text-[#4A5B53] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search coupon codes..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
              />
            </div>
            <button
              onClick={loadData}
              className="p-2 rounded-xl border border-[#DDE7E2] hover:bg-[#F4F8F6] text-[#4A5B53] transition"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#DDE7E2] bg-[#F4F8F6]/60">
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Code</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Discount</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Redemptions</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Expires</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Status</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE7E2]">
                {filteredCoupons.map((c) => (
                  <tr key={c._id} className="hover:bg-[#F4F8F6]/50 transition">
                    <td className="py-3.5 px-4">
                      <span className="font-mono font-bold text-sm text-[#159B65] bg-[#EBF7F1] px-2.5 py-1 rounded-md border border-[#159B65]/20">
                        {c.metadata?.code || c.name}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 font-semibold text-[#26332D]">
                      {c.metadata?.discountType === 'percentage'
                        ? `${c.metadata?.discountValue || 20}% OFF`
                        : `$${c.metadata?.discountValue || 10} OFF`}
                    </td>

                    <td className="py-3.5 px-4 text-[#4A5B53]">
                      {c.metadata?.usedCount || 0} / {c.metadata?.maxUses || 500}
                    </td>

                    <td className="py-3.5 px-4 text-[#4A5B53]">
                      {c.metadata?.validUntil || '2026-12-31'}
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          c.status === 'active'
                            ? 'bg-[#EBF7F1] text-[#159B65]'
                            : 'bg-[#F4F8F6] text-[#26332D]'
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setEditCoupon(c)}
                          className="p-1.5 rounded-lg border border-[#DDE7E2] hover:bg-[#F4F8F6] text-[#4A5B53] transition"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteCouponId(c._id)}
                          className="p-1.5 rounded-lg border border-[#DDE7E2] text-[#26332D] hover:bg-[#EBF7F1] transition"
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
        </div>
      )}

      {/* Tab 2: Referrals Table */}
      {activeTab === 'referrals' && (
        <div className="bg-white rounded-2xl border border-[#DDE7E2] shadow-sm overflow-hidden p-6 text-xs">
          <h2 className="text-sm font-bold text-[#26332D] mb-1">Peer Referral Activity Log</h2>
          <p className="text-[#4A5B53] mb-4">
            Referral invitations and credited rewards are read from the live referral ledger.
          </p>

          <div className="border border-[#DDE7E2] rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F4F8F6]/60 border-b border-[#DDE7E2]">
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Referring Athlete</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Invited Peer</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Credit Granted</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Referral Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE7E2]">
                {referrals.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-xs text-[#4A5B53]">
                      {loading ? 'Loading referral records...' : 'No referral records have been logged yet.'}
                    </td>
                  </tr>
                ) : (
                  referrals.map((row) => (
                    <tr key={row._id} className="hover:bg-[#F4F8F6]/50 transition">
                      <td className="py-3 px-4 font-semibold text-[#26332D]">
                        {row.metadata?.referrerName || row.name || '—'}
                      </td>
                      <td className="py-3 px-4 text-[#4A5B53]">{row.metadata?.refereeEmail || '—'}</td>
                      <td className="py-3 px-4 font-bold text-[#159B65]">{row.metadata?.rewardGranted || '—'}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#EBF7F1] text-[#159B65]">
                          {row.status || '—'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Add Coupon */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-md w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <h3 className="text-sm font-bold text-[#26332D]">Register Coupon Code</h3>
              <button onClick={() => setShowAddModal(false)} className="p-1 text-[#26332D] hover:text-[#26332D]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCoupon} className="py-4 space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-[#26332D] block mb-1">Promo Code *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. FLASH30"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none font-mono uppercase font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Discount Type</label>
                  <select
                    value={formData.discountType}
                    onChange={(e) =>
                      setFormData({ ...formData, discountType: e.target.value as 'percentage' | 'fixed' })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount ($)</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Discount Value</label>
                  <input
                    type="number"
                    min={1}
                    value={formData.discountValue}
                    onChange={(e) => setFormData({ ...formData, discountValue: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Usage Limit (Max Uses)</label>
                  <input
                    type="number"
                    min={1}
                    value={formData.maxUses}
                    onChange={(e) => setFormData({ ...formData, maxUses: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Expiry Date</label>
                  <input
                    type="date"
                    value={formData.validUntil}
                    onChange={(e) => setFormData({ ...formData, validUntil: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-[#26332D] block mb-1">Campaign Note</label>
                <textarea
                  rows={2}
                  placeholder="Internal marketing note..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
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
                  {actionLoading ? 'Deploying...' : 'Activate Code'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Coupon */}
      {editCoupon && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-md w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <h3 className="text-sm font-bold text-[#26332D]">Edit Promo Code</h3>
              <button onClick={() => setEditCoupon(null)} className="p-1 text-[#26332D] hover:text-[#26332D]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateCoupon} className="py-4 space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-[#26332D] block mb-1">Status</label>
                <select
                  value={editCoupon.status}
                  onChange={(e) => setEditCoupon({ ...editCoupon, status: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="expired">Expired</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-[#26332D] block mb-1">Description</label>
                <textarea
                  rows={2}
                  value={editCoupon.description || ''}
                  onChange={(e) => setEditCoupon({ ...editCoupon, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div className="pt-4 border-t border-[#DDE7E2] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditCoupon(null)}
                  className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#4A5B53]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65] disabled:opacity-50"
                >
                  {actionLoading ? 'Saving...' : 'Update Coupon'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal: Delete */}
      {deleteCouponId && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-sm w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="w-10 h-10 rounded-full bg-[#EBF7F1] text-[#26332D] flex items-center justify-center mb-3">
              <AlertCircle className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-[#26332D]">Revoke Coupon Code?</h3>
            <p className="text-xs text-[#4A5B53] mt-1 leading-relaxed">
              This code will no longer be valid for checkout discounts.
            </p>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                onClick={() => setDeleteCouponId(null)}
                className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#4A5B53]"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteCoupon}
                disabled={actionLoading}
                className="px-4 py-2 rounded-xl bg-[#26332D] text-white text-xs font-semibold hover:bg-[#26332D] disabled:opacity-50"
              >
                {actionLoading ? 'Deleting...' : 'Confirm Revoke'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CouponReferralManagementPage;
