import React, { useEffect, useState } from 'react';
import { adminService, AdminSubscriptionRecord } from '../../../services/adminService';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  CreditCard,
  Edit2,
  Eye,
  FileDown,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  TrendingUp,
  X,
} from 'lucide-react';
import { formatCurrency } from '../../../utils/finance';

interface PlanForm {
  name: string;
  planCode: string;
  price: number;
  interval: 'monthly' | 'annual';
  description: string;
  features: string;
}

const EMPTY_FORM: PlanForm = {
  name: '',
  planCode: '',
  price: 0,
  interval: 'monthly',
  description: '',
  features: '',
};

function isPlanTier(record: AdminSubscriptionRecord): boolean {
  return Boolean(
    record?.metadata?.isTierDefinition ||
      record?.metadata?.isPlanCatalog ||
      !record?.userId
  );
}

function getPrice(record: AdminSubscriptionRecord, cycle?: 'monthly' | 'annual'): number {
  const meta = record?.metadata || {};
  const candidates =
    cycle === 'annual'
      ? [meta.priceAnnual, meta.price]
      : cycle === 'monthly'
      ? [meta.priceMonthly, meta.price]
      : [meta.priceMonthly, meta.price, meta.amount];
  for (const candidate of candidates) {
    if (typeof candidate === 'number' && Number.isFinite(candidate) && candidate >= 0) return candidate;
    if (typeof candidate === 'string' && candidate.trim() !== '' && !Number.isNaN(Number(candidate))) {
      const parsed = Number(candidate);
      if (parsed >= 0) return parsed;
    }
  }
  return 0;
}

function getInterval(record: AdminSubscriptionRecord): string {
  const value = String(record?.metadata?.billingInterval || record?.metadata?.interval || record?.metadata?.billingCycle || 'monthly');
  return ['monthly', 'annual', 'yearly', 'quarterly'].includes(value.toLowerCase()) ? value.toLowerCase() : 'monthly';
}

export const SubscriptionManagementPage: React.FC = () => {
  const [subscriptions, setSubscriptions] = useState<AdminSubscriptionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [viewRecord, setViewRecord] = useState<AdminSubscriptionRecord | null>(null);
  const [editRecord, setEditRecord] = useState<AdminSubscriptionRecord | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [form, setForm] = useState<PlanForm>(EMPTY_FORM);

  const fetchSubscriptions = () => adminService.getSubscriptions();

  const loadSubscriptions = async () => {
    setLoading(true);
    try {
      const data = await fetchSubscriptions();
      setSubscriptions(Array.isArray(data) ? data : []);
    } catch {
      setToast({ type: 'error', message: 'Failed to retrieve subscription records.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchSubscriptions()
      .then((data) => {
        if (active) setSubscriptions(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (active) setToast({ type: 'error', message: 'Failed to retrieve subscription records.' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCreatePlan = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name.trim() || !form.planCode.trim()) {
      setToast({ type: 'error', message: 'Plan name and plan code are required.' });
      return;
    }
    if (form.price < 0 || !Number.isFinite(form.price)) {
      setToast({ type: 'error', message: 'Enter a valid, non-negative price.' });
      return;
    }

    setActionLoading(true);
    try {
      const price = Number(form.price);
      await adminService.createSubscription({
        name: form.name.trim(),
        title: form.name.trim(),
        description: form.description.trim(),
        status: 'active',
        metadata: {
          isTierDefinition: true,
          planCode: form.planCode.trim().toUpperCase(),
          priceMonthly: form.interval === 'monthly' ? price : 0,
          priceAnnual: form.interval === 'annual' ? price : 0,
          price,
          billingInterval: form.interval,
          features: form.features.split('\n').map((item) => item.trim()).filter(Boolean),
        },
      });
      setToast({ type: 'success', message: 'Membership tier created in the live catalog.' });
      setShowAddModal(false);
      setForm(EMPTY_FORM);
      await loadSubscriptions();
    } catch {
      setToast({ type: 'error', message: 'Failed to create subscription plan.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateRecord = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editRecord) return;
    setActionLoading(true);
    try {
      const metadata: NonNullable<AdminSubscriptionRecord['metadata']> = {
        ...(editRecord.metadata || {}),
      };
      if (isPlanTier(editRecord)) {
        const monthly = getPrice(editRecord, 'monthly');
        const annual = getPrice(editRecord, 'annual');
        const rawFeatures: unknown = metadata.features;
        metadata.priceMonthly = monthly;
        metadata.priceAnnual = annual;
        metadata.price = monthly;
        metadata.billingInterval = getInterval(editRecord);
        if (Array.isArray(rawFeatures)) {
          metadata.features = rawFeatures.filter(Boolean);
        } else if (typeof rawFeatures === 'string') {
          metadata.features = rawFeatures
            .split('\n')
            .map((item: string) => item.trim())
            .filter(Boolean);
        } else {
          metadata.features = [];
        }
      }
      await adminService.updateSubscription(editRecord._id, {
        name: editRecord.name,
        title: editRecord.name,
        description: editRecord.description,
        status: editRecord.status,
        metadata,
      });
      setToast({ type: 'success', message: 'Subscription record updated.' });
      setEditRecord(null);
      await loadSubscriptions();
    } catch {
      setToast({ type: 'error', message: 'Failed to update subscription.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!cancelId) return;
    setActionLoading(true);
    try {
      await adminService.updateSubscription(cancelId, { status: 'cancelled' });
      setToast({ type: 'success', message: 'Membership cancelled. The record remains in the ledger.' });
      setCancelId(null);
      await loadSubscriptions();
    } catch {
      setToast({ type: 'error', message: 'Failed to cancel subscription.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleExportCSV = () => {
    const exportData = subscriptions.map((record) => ({
      ID: record._id,
      Type: isPlanTier(record) ? 'Plan Tier' : 'Member Subscription',
      Name: record.name || record.title || '',
      PlanCode: record.metadata?.planCode || '',
      MonthlyPrice: getPrice(record, 'monthly'),
      AnnualPrice: getPrice(record, 'annual'),
      Interval: getInterval(record),
      Status: record.status,
      Member: record.metadata?.clientEmail || '',
      Created: record.createdAt ? new Date(record.createdAt).toISOString() : '',
    }));
    adminService.exportToCSV('platform-subscriptions-ledger', exportData);
  };

  const filteredRecords = subscriptions.filter((record) => {
    const haystack = [
      record.name,
      record.title,
      record.metadata?.planCode,
      record.metadata?.clientName,
      record.metadata?.clientEmail,
    ].filter(Boolean).join(' ').toLowerCase();
    return (
      haystack.includes(searchTerm.toLowerCase()) &&
      (statusFilter === 'all' || String(record.status).toLowerCase() === statusFilter)
    );
  });

  const memberSubscriptions = subscriptions.filter((record) => !isPlanTier(record));
  const activeMemberships = memberSubscriptions.filter(
    (record) => String(record.status).toLowerCase() === 'active'
  );
  const estimatedMRR = activeMemberships.reduce((sum, record) => {
    const price = getPrice(record);
    return sum + (getInterval(record) === 'annual' ? price / 12 : price);
  }, 0);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {toast && (
        <div
          className={`p-4 rounded-xl text-sm font-medium flex items-center justify-between border ${
            toast.type === 'success'
              ? 'bg-[#EBF7F1] text-[#159B65] border-[#159B65]/30'
              : 'bg-[#F4F8F6] text-[#26332D] border-[#DDE7E2]'
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4 text-[#26332D]" />}
            <span>{toast.message}</span>
          </div>
          <button onClick={() => setToast(null)} aria-label="Dismiss">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#26332D]">Subscription Plans & Memberships</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Manage live catalog tiers and member subscriptions from the same persisted ledger.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-white text-[#26332D] text-xs font-semibold hover:bg-[#F4F8F6]"
          >
            <FileDown className="w-4 h-4 text-[#4A5B53]" />
            Export CSV
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65]"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            New Plan Tier
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
            <CreditCard className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Active Memberships</div>
            <div className="text-2xl font-bold text-[#159B65] mt-0.5">{activeMemberships.length}</div>
          </div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Estimated MRR</div>
            <div className="text-2xl font-bold text-[#26332D] mt-0.5">{formatCurrency(estimatedMRR)}</div>
          </div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Catalog Tiers</div>
            <div className="text-2xl font-bold text-[#26332D] mt-0.5">
              {subscriptions.filter(isPlanTier).length}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-[#4A5B53] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search plans, plan code, member email..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-[#DDE7E2] focus:border-[#159B65] focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-medium text-[#26332D] focus:border-[#159B65] outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="cancelled">Cancelled</option>
            <option value="past_due">Past Due</option>
          </select>
          <button
            onClick={() => void loadSubscriptions()}
            className="p-2 rounded-xl border border-[#DDE7E2] hover:bg-[#F4F8F6] text-[#4A5B53]"
            title="Reload subscriptions"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#DDE7E2] shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <RefreshCw className="w-8 h-8 text-[#159B65] animate-spin mx-auto mb-2" />
            <p className="text-xs text-[#4A5B53] font-medium">Synchronizing subscription ledger...</p>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="p-12 text-center">
            <CreditCard className="w-12 h-12 text-[#4A5B53] mx-auto mb-3 opacity-50" />
            <h3 className="text-sm font-bold text-[#26332D]">No subscription records found</h3>
            <p className="text-xs text-[#4A5B53] mt-1">Create a tier or modify your query.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DDE7E2] bg-[#F4F8F6]/60">
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider">Record</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider">Type</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider">Pricing</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider">Cadence</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider">Status</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider">Created</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE7E2] text-xs">
                {filteredRecords.map((record) => {
                  const tier = isPlanTier(record);
                  const interval = getInterval(record);
                  return (
                    <tr key={record._id} className="hover:bg-[#F4F8F6]/50">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#26332D]">{record.name || record.title}</div>
                        <div className="text-[11px] text-[#4A5B53]">
                          {record.metadata?.planCode || (tier ? 'PLAN_TIER' : 'MEMBER_RECORD')}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-[#4A5B53]">{tier ? 'Catalog Tier' : 'Member Subscription'}</td>
                      <td className="py-3.5 px-4 font-bold text-[#26332D]">{formatCurrency(getPrice(record))}</td>
                      <td className="py-3.5 px-4 capitalize text-[#4A5B53]">{interval}</td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            String(record.status).toLowerCase() === 'active'
                              ? 'bg-[#EBF7F1] text-[#159B65]'
                              : 'bg-[#F4F8F6] text-[#4A5B53]'
                          }`}
                        >
                          {record.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-[#4A5B53]">
                        {record.createdAt ? new Date(record.createdAt).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setViewRecord(record)}
                            className="p-1.5 rounded-lg border border-[#DDE7E2] hover:bg-[#F4F8F6] text-[#4A5B53]"
                            title="View details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setEditRecord({ ...record })}
                            className="p-1.5 rounded-lg border border-[#DDE7E2] hover:bg-[#F4F8F6] text-[#4A5B53]"
                            title="Edit record"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          {!tier && String(record.status).toLowerCase() === 'active' && (
                            <button
                              onClick={() => setCancelId(record._id)}
                              className="p-1.5 rounded-lg border border-[#DDE7E2] text-[#4A5B53] hover:bg-[#F4F8F6]"
                              title="Cancel membership"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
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

      {viewRecord && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#159B65]" />
                <h3 className="text-sm font-bold text-[#26332D]">{viewRecord.name || viewRecord.title}</h3>
              </div>
              <button onClick={() => setViewRecord(null)} aria-label="Close">
                <X className="w-5 h-5 text-[#4A5B53]" />
              </button>
            </div>
            <div className="py-4 space-y-3.5 text-xs">
              <div className="bg-[#F4F8F6] p-3 rounded-xl border border-[#DDE7E2] flex items-center justify-between">
                <div>
                  <span className="text-[#4A5B53] block text-[11px]">Pricing:</span>
                  <span className="text-lg font-bold text-[#159B65]">
                    {formatCurrency(getPrice(viewRecord))} / {getInterval(viewRecord)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[#4A5B53] block text-[11px]">Status:</span>
                  <span className="font-bold uppercase text-[#26332D]">{viewRecord.status}</span>
                </div>
              </div>
              <p className="text-[#4A5B53] leading-relaxed">
                {viewRecord.description || 'No description recorded for this subscription record.'}
              </p>
              <div className="space-y-1.5">
                {(Array.isArray(viewRecord.metadata?.features) ? viewRecord.metadata.features : []).map((feature: string, index: number) => (
                  <div key={index} className="flex items-center gap-2 text-[#4A5B53]">
                    <Check className="w-3.5 h-3.5 text-[#159B65]" />
                    {feature}
                  </div>
                ))}
              </div>
            </div>
            <div className="pt-3 border-t border-[#DDE7E2] flex justify-end">
              <button
                onClick={() => setViewRecord(null)}
                className="px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <h3 className="text-sm font-bold text-[#26332D]">Create Membership Plan Tier</h3>
              <button onClick={() => setShowAddModal(false)} aria-label="Close">
                <X className="w-5 h-5 text-[#4A5B53]" />
              </button>
            </div>
            <form onSubmit={handleCreatePlan} className="py-4 space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-[#26332D] block mb-1">Plan Display Name *</label>
                <input
                  required
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Plan Code *</label>
                  <input
                    required
                    value={form.planCode}
                    onChange={(event) => setForm({ ...form, planCode: event.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Price (USD)</label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={form.price}
                    onChange={(event) => setForm({ ...form, price: Number(event.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="font-bold text-[#26332D] block mb-1">Billing Interval</label>
                <select
                  value={form.interval}
                  onChange={(event) => setForm({ ...form, interval: event.target.value as 'monthly' | 'annual' })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                >
                  <option value="monthly">Monthly</option>
                  <option value="annual">Annual</option>
                </select>
              </div>
              <div>
                <label className="font-bold text-[#26332D] block mb-1">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>
              <div>
                <label className="font-bold text-[#26332D] block mb-1">Features (one per line)</label>
                <textarea
                  rows={3}
                  value={form.features}
                  onChange={(event) => setForm({ ...form, features: event.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>
              <div className="pt-4 border-t border-[#DDE7E2] flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-[#4A5B53] text-xs font-semibold">
                  Cancel
                </button>
                <button type="submit" disabled={actionLoading} className="px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold disabled:opacity-50">
                  {actionLoading ? 'Saving...' : 'Deploy Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editRecord && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <h3 className="text-sm font-bold text-[#26332D]">Edit Subscription Record</h3>
              <button onClick={() => setEditRecord(null)} aria-label="Close">
                <X className="w-5 h-5 text-[#4A5B53]" />
              </button>
            </div>
            <form onSubmit={handleUpdateRecord} className="py-4 space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-[#26332D] block mb-1">Name</label>
                <input
                  required
                  value={editRecord.name || ''}
                  onChange={(event) => setEditRecord({ ...editRecord, name: event.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Status</label>
                  <select
                    value={editRecord.status}
                    onChange={(event) => setEditRecord({ ...editRecord, status: event.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  >
                    <option value="active">Active</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="past_due">Past Due</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Interval</label>
                  <select
                    value={getInterval(editRecord)}
                    onChange={(event) =>
                      setEditRecord({
                        ...editRecord,
                        metadata: { ...(editRecord.metadata || {}), billingInterval: event.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="annual">Annual</option>
                  </select>
                </div>
              </div>
              {isPlanTier(editRecord) && (
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Monthly price (USD)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={getPrice(editRecord, 'monthly')}
                    onChange={(event) =>
                      setEditRecord({
                        ...editRecord,
                        metadata: {
                          ...(editRecord.metadata || {}),
                          priceMonthly: Number(event.target.value),
                          price: Number(event.target.value),
                        },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>
              )}
              {isPlanTier(editRecord) && (
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Features (one per line)</label>
                  <textarea
                    rows={3}
                    value={(Array.isArray(editRecord.metadata?.features) ? editRecord.metadata.features : []).join('\n')}
                    onChange={(event) =>
                      setEditRecord({
                        ...editRecord,
                        metadata: {
                          ...(editRecord.metadata || {}),
                          features: event.target.value.split('\n').map((item) => item.trim()).filter(Boolean),
                        },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>
              )}
              <div>
                <label className="font-bold text-[#26332D] block mb-1">Description</label>
                <textarea
                  rows={2}
                  value={editRecord.description || ''}
                  onChange={(event) => setEditRecord({ ...editRecord, description: event.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>
              <div className="pt-4 border-t border-[#DDE7E2] flex justify-end gap-2">
                <button type="button" onClick={() => setEditRecord(null)} className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-[#4A5B53] text-xs font-semibold">
                  Cancel
                </button>
                <button type="submit" disabled={actionLoading} className="px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold disabled:opacity-50">
                  {actionLoading ? 'Saving...' : 'Update Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {cancelId && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-sm w-full p-6 shadow-xl">
            <div className="w-10 h-10 rounded-full bg-[#EBF7F1] text-[#159B65] flex items-center justify-center mb-3">
              <AlertCircle className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-[#26332D]">Cancel membership?</h3>
            <p className="text-xs text-[#4A5B53] mt-1 leading-relaxed">
              The subscription will be marked cancelled. Its ledger record and payment history remain intact.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button onClick={() => setCancelId(null)} className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#4A5B53]">
                Keep Active
              </button>
              <button onClick={() => void handleCancel()} disabled={actionLoading} className="px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold disabled:opacity-50">
                {actionLoading ? 'Cancelling...' : 'Cancel Subscription'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SubscriptionManagementPage;
