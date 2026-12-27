import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Lock,
  Receipt,
  RefreshCw,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import { planService, BillingCycle, CatalogPlan } from '../../../services/planService';
import { formatCurrency, getPaymentAmount, isSettledPayment } from '../../../utils/finance';
import { userService } from '../../../services/userService';
import { useAuthStore } from '../../../store/authStore';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';

interface MembershipRecord {
  _id: string;
  status: string;
  name?: string;
  title?: string;
  metadata?: {
    planCode?: string;
    planName?: string;
    price?: number;
    billingCycle?: string;
    currentPeriodEnd?: string;
    [key: string]: unknown;
  };
}

interface PaymentRecord {
  _id: string;
  status: string;
  createdAt?: string;
  metadata?: {
    amount?: number;
    grossAmount?: number;
    currency?: string;
    invoiceId?: string;
    planName?: string;
    gateway?: string;
    [key: string]: unknown;
  };
}

export const MembershipBillingPage: React.FC = () => {
  const { user } = useAuthStore();
  const [plans, setPlans] = useState<CatalogPlan[]>([]);
  const [memberships, setMemberships] = useState<MembershipRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [checkoutPlan, setCheckoutPlan] = useState<CatalogPlan | null>(null);
  const [processing, setProcessing] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<PaymentRecord | null>(null);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const fetchBillingData = () =>
    Promise.all([
      planService.getCatalogPlans(),
      userService.getSubscriptions({ limit: 200 }),
      userService.getPayments({ limit: 200 }),
    ]);

  const loadData = async () => {
    try {
      const [catalog, userSubscriptions, userPayments] = await fetchBillingData();
      setPlans(catalog);
      setMemberships(Array.isArray(userSubscriptions) ? userSubscriptions : []);
      setPayments(Array.isArray(userPayments) ? userPayments : []);
      setError(null);
    } catch {
      setError('Membership information could not be synchronized with the platform.');
    } finally {
      setLoading(false);
    }
  };

  const reloadData = () => {
    setLoading(true);
    setError(null);
    void loadData();
  };

  useEffect(() => {
    let active = true;
    fetchBillingData()
      .then(([catalog, userSubscriptions, userPayments]) => {
        if (!active) return;
        setPlans(catalog);
        setMemberships(Array.isArray(userSubscriptions) ? userSubscriptions : []);
        setPayments(Array.isArray(userPayments) ? userPayments : []);
        setError(null);
      })
      .catch(() => {
        if (active) setError('Membership information could not be synchronized with the platform.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const activeMembership = memberships.find((m) => String(m.status).toLowerCase() === 'active');
  const currentPlan =
    plans.find((p) => p.planCode && p.planCode === activeMembership?.metadata?.planCode) ||
    plans.find((p) => p.name === activeMembership?.metadata?.planName) ||
    null;

  const handleSwitchPlan = async () => {
    if (!checkoutPlan) return;
    setProcessing(true);
    try {
      await userService.switchMembership(checkoutPlan.id, billingCycle);
      setToast({ type: 'success', message: `Membership activated: ${checkoutPlan.name}.` });
      setCheckoutPlan(null);
      await loadData();
    } catch {
      setToast({ type: 'error', message: 'The membership could not be activated. No local changes were made.' });
    } finally {
      setProcessing(false);
    }
  };

  const handleCancelMembership = async () => {
    if (!activeMembership) return;
    setCancelling(true);
    try {
      await userService.cancelMembership(activeMembership._id);
      setConfirmCancelOpen(false);
      setToast({ type: 'success', message: 'Your active membership has been cancelled.' });
      await loadData();
    } catch {
      setToast({ type: 'error', message: 'Could not cancel the active membership. Please retry.' });
    } finally {
      setCancelling(false);
    }
  };

  const formatDate = (value?: string) =>
    value ? new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A';

  const checkoutPrice = checkoutPlan ? planService.getPlanPrice(checkoutPlan, billingCycle) : 0;

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-2xl shadow-xl flex items-center gap-3 border text-xs font-semibold ${
            toast.type === 'error'
              ? 'bg-[#F4F8F6] border-[#DDE7E2] text-[#26332D]'
              : 'bg-[#EBF7F1] border-[#159B65]/30 text-[#26332D]'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-5 h-5 text-[#26332D]" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-[#159B65]" />
          )}
          {toast.message}
          <button onClick={() => setToast(null)} aria-label="Dismiss">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="bg-[#26332D] rounded-3xl p-8 text-white shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#EBF7F1] text-xs font-semibold mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              Subscription & Billing Tier
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight">Membership & Billing</h1>
            <p className="text-[#DDE7E2] text-sm mt-1 max-w-xl">
              Choose a live catalog tier. Your membership and its transaction receipt are both persisted to your account.
            </p>
          </div>
          <div className="bg-white/10 p-5 rounded-2xl border border-white/15 min-w-64">
            <span className="text-xs uppercase tracking-wider text-[#EBF7F1] font-bold">Current Membership</span>
            <h3 className="text-xl font-black text-white mt-2">
              {currentPlan?.name || activeMembership?.metadata?.planName || 'No active membership'}
            </h3>
            <p className="text-xs text-[#DDE7E2] mt-1">
              {activeMembership?.metadata?.currentPeriodEnd
                ? `Renews: ${formatDate(activeMembership.metadata.currentPeriodEnd)}`
                : 'No renewal date recorded'}
            </p>
            {activeMembership && (
              <button
                type="button"
                onClick={() => setConfirmCancelOpen(true)}
                className="mt-3 text-[11px] font-bold text-white/90 underline hover:text-white"
              >
                Cancel Membership
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="bg-[#EBF7F1] border border-[#159B65]/30 rounded-2xl p-4 flex items-start gap-3">
        <Shield className="w-5 h-5 text-[#159B65] shrink-0 mt-0.5" />
        <p className="text-xs text-[#26332D]">
          <strong className="font-bold">Platform ledger checkout:</strong> no external card processor is used. Confirming a switch creates a real membership record and a settled ledger payment in the platform database.
        </p>
      </div>

      {error && (
        <div className="bg-[#F4F8F6] border border-[#DDE7E2] rounded-2xl p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-xs font-semibold">
            <AlertCircle className="w-4 h-4 text-[#26332D]" />
            {error}
          </div>
          <button
            onClick={reloadData}
            className="px-3 py-1.5 rounded-lg bg-white border border-[#DDE7E2] text-xs font-bold"
          >
            Retry
          </button>
        </div>
      )}

      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold text-[#26332D]">Choose the right tier for your goals</h2>
            <p className="text-xs text-[#4A5B53] mt-1">Plans and prices come from the live administrator-managed catalog.</p>
          </div>
          <div className="flex items-center gap-2">
            <span className={`text-xs font-semibold ${billingCycle === 'monthly' ? 'text-[#26332D]' : 'text-[#4A5B53]'}`}>Monthly</span>
            <button
              type="button"
              onClick={() => setBillingCycle(billingCycle === 'monthly' ? 'annual' : 'monthly')}
              className="w-12 h-7 rounded-full bg-[#159B65] p-1 flex items-center"
              aria-label="Toggle billing cycle"
            >
              <div className={`w-5 h-5 rounded-full bg-white transition-transform ${billingCycle === 'annual' ? 'translate-x-5' : ''}`} />
            </button>
            <span className={`text-xs font-semibold ${billingCycle === 'annual' ? 'text-[#26332D]' : 'text-[#4A5B53]'}`}>Annual</span>
            <button
              onClick={reloadData}
              className="p-2 rounded-xl border border-[#DDE7E2] text-[#4A5B53] hover:bg-[#F4F8F6]"
              title="Reload billing data"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-[#DDE7E2]">
            <RefreshCw className="w-8 h-8 text-[#159B65] animate-spin mx-auto mb-3" />
            <p className="text-sm text-[#4A5B53]">Synchronizing catalog and billing history...</p>
          </div>
        ) : plans.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-[#DDE7E2]">
            <CreditCard className="w-10 h-10 text-[#4A5B53] mx-auto mb-3" />
            <h3 className="text-base font-bold">No membership tiers published</h3>
            <p className="text-xs text-[#4A5B53] mt-1">Published tiers will appear here automatically.</p>
          </div>
        ) : (
          <div className={`grid gap-6 ${plans.length === 1 ? 'grid-cols-1 max-w-md' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'}`}>
            {plans.map((plan) => {
              const isCurrent = currentPlan?.id === plan.id;
              const price = planService.getPlanPrice(plan, billingCycle);
              return (
                <div
                  key={plan.id}
                  className={`rounded-3xl p-6 border flex flex-col justify-between relative ${
                    isCurrent
                      ? 'bg-white border-2 border-[#159B65] shadow-lg'
                      : plan.popular
                      ? 'bg-white border-[#159B65]/40 shadow-md'
                      : 'bg-white border-[#DDE7E2] shadow-sm'
                  }`}
                >
                  {isCurrent && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 bg-[#159B65] text-white text-[10px] font-black uppercase rounded-full">
                      Active Plan
                    </span>
                  )}
                  <div>
                    <h3 className="text-lg font-bold text-[#26332D]">{plan.name}</h3>
                    <p className="text-xs text-[#4A5B53] mt-1 min-h-[36px]">
                      {plan.description || 'A live membership tier published by the administrator.'}
                    </p>
                    <div className="mt-4 mb-6">
                      <span className="text-3xl font-black text-[#26332D]">{formatCurrency(price)}</span>
                      <span className="text-xs text-[#4A5B53] ml-1">/ {billingCycle === 'annual' ? 'yr' : 'mo'}</span>
                    </div>
                    <div className="space-y-3 border-t border-[#DDE7E2] pt-5">
                      {plan.features.length === 0 ? (
                        <p className="text-xs text-[#4A5B53]">No features published for this tier.</p>
                      ) : (
                        plan.features.map((feature, index) => (
                          <div key={`${plan.id}-${index}`} className="flex items-start gap-2 text-xs text-[#4A5B53]">
                            <CheckCircle2 className="w-4 h-4 text-[#159B65] shrink-0 mt-0.5" />
                            <span>{feature}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                  <div className="mt-8 pt-4 border-t border-[#DDE7E2]">
                    {isCurrent ? (
                      <button disabled className="w-full py-2.5 rounded-xl bg-[#EBF7F1] text-[#159B65] font-bold text-xs cursor-default">
                        Current Active Plan
                      </button>
                    ) : (
                      <button
                        onClick={() => setCheckoutPlan(plan)}
                        className={`w-full py-2.5 rounded-xl font-bold text-xs transition ${
                          plan.popular
                            ? 'bg-[#159B65] hover:bg-[#159B65] text-white'
                            : 'bg-[#26332D] hover:bg-[#159B65] text-white'
                        }`}
                      >
                        Switch to {plan.name}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
          <div>
            <h3 className="text-base font-bold text-[#26332D] flex items-center gap-2">
              <Receipt className="w-5 h-5 text-[#159B65]" />
              Payment History & Invoices
            </h3>
            <p className="text-xs text-[#4A5B53]">Ledger receipts recorded for your account.</p>
          </div>
          <span className="text-xs font-semibold text-[#4A5B53]">{payments.length} receipts</span>
        </div>
        {payments.length === 0 ? (
          <div className="py-10 text-center">
            <Receipt className="w-10 h-10 text-[#4A5B53] mx-auto mb-3" />
            <p className="text-sm font-bold text-[#26332D]">No transactions recorded yet</p>
            <p className="text-xs text-[#4A5B53] mt-1">Switching to a membership tier will create your first ledger receipt.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#DDE7E2] text-[#4A5B53] uppercase tracking-wider font-semibold">
                  <th className="pb-3">Invoice</th>
                  <th className="pb-3">Billing Date</th>
                  <th className="pb-3">Tier</th>
                  <th className="pb-3">Amount</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE7E2]">
                {payments.map((payment) => (
                  <tr key={payment._id} className="hover:bg-[#F4F8F6] transition">
                    <td className="py-3 font-mono font-bold text-[#26332D]">
                      {payment.metadata?.invoiceId || payment._id.slice(-8).toUpperCase()}
                    </td>
                    <td className="py-3 text-[#4A5B53]">{formatDate(payment.createdAt)}</td>
                    <td className="py-3 font-semibold text-[#26332D]">
                      {payment.metadata?.planName ||
                        (typeof payment.metadata?.type === 'string' ? payment.metadata.type : '') ||
                        'Platform ledger'}
                    </td>
                    <td className="py-3 font-bold text-[#26332D]">
                      {formatCurrency(getPaymentAmount(payment), payment.metadata?.currency)}
                    </td>
                    <td className="py-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        isSettledPayment(payment.status)
                          ? 'bg-[#EBF7F1] text-[#159B65]'
                          : 'bg-[#F4F8F6] text-[#4A5B53]'
                      }`}>
                        {payment.status}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => setSelectedReceipt(payment)}
                        className="text-xs font-bold text-[#159B65] hover:underline"
                      >
                        View Receipt
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {checkoutPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-xl border border-[#DDE7E2]">
            <div className="flex items-center justify-between pb-4 border-b border-[#DDE7E2]">
              <div>
                <h3 className="text-lg font-bold text-[#26332D]">Confirm membership switch</h3>
                <p className="text-xs text-[#4A5B53]">
                  {checkoutPlan.name} · {billingCycle === 'annual' ? 'Annual' : 'Monthly'} billing
                </p>
              </div>
              <button onClick={() => setCheckoutPlan(null)} aria-label="Close checkout">
                <X className="w-5 h-5 text-[#4A5B53]" />
              </button>
            </div>

            <div className="mt-4 bg-[#EBF7F1] border border-[#159B65]/30 rounded-2xl p-3 flex items-center gap-2 text-xs text-[#26332D]">
              <Shield className="w-4 h-4 text-[#159B65] shrink-0" />
              This action creates a real membership record and a settled platform ledger receipt.
            </div>

            <div className="mt-4 rounded-2xl p-4 text-xs space-y-1.5 border border-[#DDE7E2] bg-[#F4F8F6]">
              <div className="flex justify-between text-[#4A5B53]">
                <span>Selected tier:</span>
                <span className="font-bold text-[#26332D]">{checkoutPlan.name}</span>
              </div>
              <div className="flex justify-between text-[#4A5B53]">
                <span>Billing cycle:</span>
                <span className="font-bold text-[#26332D] capitalize">{billingCycle}</span>
              </div>
              <div className="flex justify-between font-bold text-[#26332D] border-t border-[#DDE7E2] pt-1.5 text-sm">
                <span>Total due today:</span>
                <span className="text-[#159B65]">{formatCurrency(checkoutPrice)} USD</span>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-[#DDE7E2] mt-4">
              <button
                type="button"
                onClick={() => setCheckoutPlan(null)}
                className="px-4 py-2 text-xs font-bold text-[#4A5B53] hover:bg-[#F4F8F6] rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleSwitchPlan()}
                disabled={processing}
                className="px-6 py-2.5 text-xs font-bold bg-[#159B65] hover:bg-[#159B65] text-white rounded-xl transition disabled:opacity-50 flex items-center gap-2"
              >
                {processing ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Saving membership...
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    Confirm {formatCurrency(checkoutPrice)}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl border border-[#DDE7E2]">
            <div className="flex items-center justify-between pb-4 border-b border-[#DDE7E2]">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-[#159B65]" />
                <h3 className="font-bold text-base text-[#26332D]">Receipt Voucher</h3>
              </div>
              <button onClick={() => setSelectedReceipt(null)} aria-label="Close receipt">
                <X className="w-5 h-5 text-[#4A5B53]" />
              </button>
            </div>
            <div className="py-6 space-y-4 text-xs">
              <div className="text-center pb-4 border-b border-[#DDE7E2]">
                <p className="text-[10px] text-[#4A5B53] uppercase font-bold tracking-wider">Fitness Tracker Platform</p>
                <p className="text-2xl font-black text-[#26332D] mt-1">
                  {formatCurrency(getPaymentAmount(selectedReceipt), selectedReceipt.metadata?.currency)} USD
                </p>
                <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#EBF7F1] text-[#159B65]">
                  {selectedReceipt.status}
                </span>
              </div>
              <div className="space-y-2 text-[#4A5B53]">
                <div className="flex justify-between"><span>Invoice ID:</span><strong className="font-mono text-[#26332D]">{selectedReceipt.metadata?.invoiceId || selectedReceipt._id}</strong></div>
                <div className="flex justify-between"><span>Billed To:</span><strong className="text-[#26332D]">{user?.fullName || 'Fitness Member'}</strong></div>
                <div className="flex justify-between"><span>Date:</span><strong className="text-[#26332D]">{formatDate(selectedReceipt.createdAt)}</strong></div>
                <div className="flex justify-between"><span>Plan:</span><strong className="text-[#26332D]">{selectedReceipt.metadata?.planName || 'Platform ledger'}</strong></div>
                <div className="flex justify-between"><span>Channel:</span><strong className="text-[#26332D]">{selectedReceipt.metadata?.gateway || 'Platform Ledger'}</strong></div>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-3 border-t border-[#DDE7E2]">
              <button
                onClick={() => setSelectedReceipt(null)}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-[#159B65] text-white hover:bg-[#159B65]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={confirmCancelOpen}
        title="Cancel active membership?"
        description="Your active plan will be marked cancelled immediately. Your past payment receipts remain available."
        tone="danger"
        confirmLabel="Cancel Membership"
        loading={cancelling}
        onCancel={() => setConfirmCancelOpen(false)}
        onConfirm={handleCancelMembership}
      />
    </div>
  );
};

export default MembershipBillingPage;
