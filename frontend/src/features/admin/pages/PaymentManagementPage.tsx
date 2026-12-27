import React, { useState, useEffect } from 'react';
import { adminService, AdminPaymentRecord } from '../../../services/adminService';
import {
  DollarSign,
  Search,
  FileDown,
  RefreshCw,
  Eye,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  X,
  Receipt,
} from 'lucide-react';
import {
  formatCurrency,
  getPaymentAmount,
  getPaymentStatusGroup,
  isSettledPayment,
} from '../../../utils/finance';

export const PaymentManagementPage: React.FC = () => {
  const [payments, setPayments] = useState<AdminPaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modals state
  const [viewPayment, setViewPayment] = useState<AdminPaymentRecord | null>(null);
  const [refundPaymentTarget, setRefundPaymentTarget] = useState<AdminPaymentRecord | null>(null);
  const [refundReason, setRefundReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const loadPayments = () => {
    adminService
      .getPayments()
      .then((data) => setPayments(data))
      .catch(() => setToast({ type: 'error', message: 'Failed to retrieve transaction ledger.' }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadPayments();
  }, []);

  const handleRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundPaymentTarget) return;
    if (!refundReason.trim()) {
      setToast({ type: 'error', message: 'Please specify the refund justification reason.' });
      return;
    }

    setActionLoading(true);
    try {
      await adminService.refundPayment(refundPaymentTarget._id, refundReason.trim());
      setToast({
        type: 'success',
        message: `Transaction ${refundPaymentTarget._id.slice(-6)} refunded successfully.`,
      });
      setRefundPaymentTarget(null);
      setRefundReason('');
      loadPayments();
    } catch {
      setToast({ type: 'error', message: 'Failed to process refund.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleExportCSV = () => {
    const exportData = payments.map((p) => ({
      TransactionID: p._id,
      Customer: p.metadata?.customerName || p.name || '',
      Email: p.metadata?.customerEmail || '',
      Amount: getPaymentAmount(p),
      Currency: p.metadata?.currency || 'USD',
      Gateway: p.metadata?.gateway || 'Platform Ledger',
      Status: p.status,
      Date: p.createdAt ? new Date(p.createdAt).toISOString() : '',
    }));
    adminService.exportToCSV('platform-payment-transactions', exportData);
  };

  // Filter & Search
  const filteredPayments = payments.filter((p) => {
    const custName = p.metadata?.customerName || p.name || '';
    const custEmail = p.metadata?.customerEmail || '';
    const matchesSearch =
      custName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      custEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p._id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus =
      statusFilter === 'all' || getPaymentStatusGroup(p.status) === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalVolume = payments
    .filter((p) => isSettledPayment(p.status))
    .reduce((sum, p) => sum + getPaymentAmount(p), 0);

  const refundedVolume = payments
    .filter((p) => getPaymentStatusGroup(p.status) === 'refunded')
    .reduce((sum, p) => sum + getPaymentAmount(p), 0);

  const totalTransactions = payments.length;
  const successfulCount = payments.filter((p) => isSettledPayment(p.status)).length;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Toast Alert */}
      {toast && (
        <div
          className={`p-4 rounded-xl text-sm font-medium flex items-center justify-between border ${
            toast.type === 'success'
              ? 'bg-[#EBF7F1] text-[#159B65] border-[#159B65]/30'
              : 'bg-[#F4F8F6] text-[#26332D] border-[#DDE7E2]'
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
          <h1 className="text-2xl font-bold tracking-tight text-[#26332D]">Payment Ledger & Transactions</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Real-time transaction receipts, gateway settlement, payout status and refund processing.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-white text-[#26332D] text-xs font-semibold hover:bg-[#F4F8F6] transition shadow-sm"
          >
            <FileDown className="w-4 h-4 text-[#4A5B53]" />
            <span>Export Ledger CSV</span>
          </button>
          <button
            onClick={loadPayments}
            className="p-2.5 rounded-xl border border-[#DDE7E2] bg-white hover:bg-[#F4F8F6] text-[#4A5B53] transition shadow-sm"
            title="Reload ledger"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Financial KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Gross Volume</div>
            <div className="text-2xl font-bold text-[#26332D] mt-0.5">${totalVolume.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Settled Charges</div>
            <div className="text-2xl font-bold text-[#159B65] mt-0.5">{successfulCount}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#F4F8F6] text-[#4A5B53] flex items-center justify-center font-bold">
            <RotateCcw className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Refunded Amount</div>
            <div className="text-2xl font-bold text-[#4A5B53] mt-0.5">{formatCurrency(refundedVolume)}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <Receipt className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Total Receipts</div>
            <div className="text-2xl font-bold text-[#26332D] mt-0.5">{totalTransactions}</div>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-[#4A5B53] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by customer, email or ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-[#DDE7E2] focus:border-[#159B65] focus:outline-none placeholder:text-[#26332D]"
          />
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-medium text-[#26332D] focus:border-[#159B65] outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="settled">Settled (Paid / Completed / Succeeded)</option>
            <option value="pending">Pending</option>
            <option value="refunded">Refunded</option>
            <option value="failed">Failed</option>
          </select>

          <button
            onClick={loadPayments}
            className="p-2 rounded-xl border border-[#DDE7E2] hover:bg-[#F4F8F6] text-[#4A5B53] transition"
            title="Reload ledger"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-2xl border border-[#DDE7E2] shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <RefreshCw className="w-8 h-8 text-[#159B65] animate-spin mx-auto mb-2" />
            <p className="text-xs text-[#4A5B53] font-medium">Loading transaction ledger...</p>
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="p-12 text-center">
            <Receipt className="w-12 h-12 text-[#26332D] mx-auto mb-3" />
            <h3 className="text-sm font-bold text-[#26332D]">No transactions found</h3>
            <p className="text-xs text-[#4A5B53] mt-1 max-w-sm mx-auto">
              No transactions match the selected filter or query.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DDE7E2] bg-[#F4F8F6]/60">
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider">Transaction ID</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider">Customer</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider">Gross Amount</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider">Gateway</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider">Status</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider">Date & Time</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE7E2] text-xs">
                {filteredPayments.map((p) => {
                  const amount = getPaymentAmount(p);
                  const isSettled = isSettledPayment(p.status);
                  const isRefunded = getPaymentStatusGroup(p.status) === 'refunded';

                  return (
                    <tr key={p._id} className="hover:bg-[#F4F8F6]/50 transition">
                      <td className="py-3.5 px-4 font-mono font-semibold text-[#26332D]">
                        #{p._id.slice(-8).toUpperCase()}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#26332D]">
                          {p.metadata?.customerName || p.name || 'Unattributed'}
                        </div>
                        <div className="text-[11px] text-[#4A5B53]">
                          {p.metadata?.customerEmail || 'No email recorded'}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-bold text-[#26332D]">
                        {formatCurrency(amount, p.metadata?.currency)}
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded-md bg-[#F4F8F6] text-[#26332D] border border-[#DDE7E2] text-[10px] font-semibold uppercase">
                          {p.metadata?.gateway || 'Platform Ledger'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            isSettled
                              ? 'bg-[#EBF7F1] text-[#159B65]'
                              : isRefunded
                              ? 'bg-[#F4F8F6] text-[#4A5B53]'
                              : 'bg-[#F4F8F6] text-[#26332D]'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-[#4A5B53]">
                        {p.createdAt ? new Date(p.createdAt).toLocaleString() : 'N/A'}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setViewPayment(p)}
                            className="p-1.5 rounded-lg border border-[#DDE7E2] hover:bg-[#F4F8F6] text-[#4A5B53] transition"
                            title="Receipt Details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {isSettled && (
                            <button
                              onClick={() => setRefundPaymentTarget(p)}
                              className="p-1.5 rounded-lg border border-[#DDE7E2] text-[#4A5B53] hover:bg-[#F4F8F6] transition"
                              title="Issue Refund"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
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

      {/* Modal: View Receipt Details */}
      {viewPayment && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-md w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-[#159B65]" />
                <h3 className="text-sm font-bold text-[#26332D]">Transaction Record</h3>
              </div>
              <button onClick={() => setViewPayment(null)} className="p-1 text-[#26332D] hover:text-[#26332D]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-3 text-xs">
              <div className="bg-[#F4F8F6] p-3 rounded-xl border border-[#DDE7E2] flex items-center justify-between">
                <div>
                  <span className="text-[#4A5B53] block text-[11px]">Gross Billed:</span>
                  <span className="text-xl font-bold text-[#159B65]">
                    {formatCurrency(getPaymentAmount(viewPayment), viewPayment.metadata?.currency)} USD
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[#4A5B53] block text-[11px]">Status:</span>
                  <span className="font-bold uppercase text-[#26332D]">{viewPayment.status}</span>
                </div>
              </div>

              <div className="space-y-2 border-t border-[#DDE7E2] pt-3">
                <div className="flex justify-between">
                  <span className="text-[#4A5B53]">Transaction Reference:</span>
                  <span className="font-mono font-medium text-[#26332D]">#{viewPayment._id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4A5B53]">Customer Name:</span>
                  <span className="font-medium text-[#26332D]">
                    {viewPayment.metadata?.customerName || viewPayment.name || 'Unattributed'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4A5B53]">Customer Email:</span>
                  <span className="font-medium text-[#26332D]">
                    {viewPayment.metadata?.customerEmail || 'No email recorded'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4A5B53]">Payment Processor:</span>
                  <span className="font-medium uppercase text-[#26332D]">
                    {viewPayment.metadata?.gateway || 'Platform Ledger'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4A5B53]">Processed Timestamp:</span>
                  <span className="font-medium text-[#26332D]">
                    {viewPayment.createdAt ? new Date(viewPayment.createdAt).toLocaleString() : 'N/A'}
                  </span>
                </div>
              </div>

              {viewPayment.metadata?.refundReason && (
                <div className="p-3 bg-[#F4F8F6] rounded-xl border border-[#DDE7E2] text-[#26332D]">
                  <span className="font-bold block mb-0.5">Refund Recorded:</span>
                  <p>{viewPayment.metadata.refundReason}</p>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-[#DDE7E2] flex items-center justify-end">
              <button
                onClick={() => setViewPayment(null)}
                className="px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65]"
              >
                Close Receipt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Process Refund */}
      {refundPaymentTarget && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-md w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <h3 className="text-sm font-bold text-[#26332D]">Issue Transaction Refund</h3>
              <button onClick={() => setRefundPaymentTarget(null)} className="p-1 text-[#26332D] hover:text-[#26332D]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRefund} className="py-4 space-y-3.5 text-xs">
              <div className="p-3 bg-[#F4F8F6] rounded-xl border border-[#DDE7E2] text-[#26332D]">
                <span className="font-bold block mb-1">Confirm Refund Amount:</span>
                <p>
                  You are about to issue a full refund of{' '}
                  <strong>{formatCurrency(getPaymentAmount(refundPaymentTarget), refundPaymentTarget.metadata?.currency)} USD</strong>{' '}
                  to {refundPaymentTarget.metadata?.customerEmail || 'the account holder'}.
                </p>
              </div>

              <div>
                <label className="font-bold text-[#26332D] block mb-1">Administrative Justification *</label>
                <textarea
                  required
                  rows={3}
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="e.g. Customer billing adjustment, satisfaction guarantee, or accidental duplicate charge..."
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div className="pt-4 border-t border-[#DDE7E2] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRefundPaymentTarget(null)}
                  className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#4A5B53]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-xl bg-[#26332D] text-white text-xs font-semibold hover:bg-[#159B65] disabled:opacity-50"
                >
                  {actionLoading ? 'Issuing Refund...' : 'Authorize Refund'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentManagementPage;
