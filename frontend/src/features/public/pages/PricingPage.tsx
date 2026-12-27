import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronDown,
  CreditCard,
  HelpCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { planService, BillingCycle, CatalogPlan } from '../../../services/planService';
import { formatCurrency } from '../../../utils/finance';
import { useAuthStore } from '../../../store/authStore';

export const PricingPage: React.FC = () => {
  const { user } = useAuthStore();
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [plans, setPlans] = useState<CatalogPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    planService
      .getCatalogPlans()
      .then((data) => {
        if (!active) return;
        setPlans(data);
        if (data.length > 0) setSelectedPlanId(data[0].id);
      })
      .catch(() => {
        if (active) setError('Membership tiers could not be loaded from the platform catalog.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const ctaLink = user ? '/user/billing' : '/register';
  const selectedPlan = plans.find((plan) => plan.id === selectedPlanId) || plans[0];

  const faqs = [
    {
      q: 'Where do these plan prices come from?',
      a: 'Every tier, price and feature list on this page is read from the live subscription catalog maintained by the administrator. No placeholder prices are shown.',
      badge: 'Live Catalog',
    },
    {
      q: 'Can I change or cancel my plan?',
      a: 'Yes. Members can switch tiers from the Membership & Billing page in the user portal. The new membership and its ledger receipt are both persisted to the platform database.',
      badge: 'Plan Flexibility',
    },
    {
      q: 'Are trainer consultation fees included?',
      a: 'Membership tiers describe platform access. Individual trainer rates are set independently by certified trainers on their verified profiles.',
      badge: 'Trainer Rates',
    },
    {
      q: 'Do you charge extra for exporting health records?',
      a: 'Data export availability depends on the features attached to your live membership tier in the catalog.',
      badge: 'Data Portability',
    },
  ];

  return (
    <div className="w-full bg-white text-[#26332D]">
      <section className="pt-10 pb-14 sm:pt-14 sm:pb-20 bg-[#F4F8F6] border-b border-[#DDE7E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#DDE7E2] text-xs font-semibold text-[#159B65] shadow-sm">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Transparent Membership Architecture</span>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.14]">
            Simple Plans for Every Stage of <br />
            <span className="text-[#159B65]">Your Fitness Evolution.</span>
          </h1>
          <p className="text-base sm:text-lg text-[#4A5B53] max-w-2xl mx-auto leading-relaxed">
            Choose the level of guidance and telemetry that matches your goals. All available tiers are published directly from the platform catalog.
          </p>

          <div className="pt-4 flex items-center justify-center gap-3">
            <span className={`text-sm font-semibold ${billingCycle === 'monthly' ? 'text-[#26332D]' : 'text-[#4A5B53]'}`}>
              Monthly Billing
            </span>
            <button
              type="button"
              onClick={() => setBillingCycle(billingCycle === 'monthly' ? 'annual' : 'monthly')}
              className="w-14 h-8 rounded-full bg-[#159B65] p-1 flex items-center transition-colors"
              aria-label="Toggle billing cycle"
            >
              <div
                className={`w-6 h-6 rounded-full bg-white shadow-md transition-transform duration-200 ${
                  billingCycle === 'annual' ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
            <span className={`text-sm font-semibold ${billingCycle === 'annual' ? 'text-[#26332D]' : 'text-[#4A5B53]'}`}>
              Annual Billing
            </span>
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-20 bg-white border-b border-[#DDE7E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {loading ? (
            <div className="py-16 text-center">
              <RefreshCw className="w-8 h-8 text-[#159B65] animate-spin mx-auto mb-3" />
              <p className="text-sm text-[#4A5B53]">Loading live membership tiers...</p>
            </div>
          ) : error ? (
            <div className="py-16 text-center">
              <AlertCircle className="w-10 h-10 text-[#26332D] mx-auto mb-3" />
              <h2 className="text-lg font-bold text-[#26332D]">Plans unavailable</h2>
              <p className="text-sm text-[#4A5B53] mt-1">{error}</p>
            </div>
          ) : plans.length === 0 ? (
            <div className="py-16 text-center">
              <CreditCard className="w-10 h-10 text-[#4A5B53] mx-auto mb-3" />
              <h2 className="text-lg font-bold text-[#26332D]">No membership tiers published yet</h2>
              <p className="text-sm text-[#4A5B53] mt-1">
                Once the administrator publishes a plan tier, it will appear here automatically.
              </p>
            </div>
          ) : (
            <div className={`grid gap-7 items-stretch ${
              plans.length === 1
                ? 'grid-cols-1 max-w-md mx-auto'
                : plans.length === 2
                ? 'grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto'
                : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
            }`}>
              {plans.map((plan) => {
                const price = planService.getPlanPrice(plan, billingCycle);
                return (
                  <div
                    key={plan.id}
                    className={`rounded-3xl p-7 flex flex-col justify-between transition-all ${
                      plan.popular
                        ? 'bg-[#F4F8F6] border-2 border-[#159B65] shadow-lg relative lg:-translate-y-1'
                        : 'bg-white border border-[#DDE7E2] shadow-sm hover:border-[#159B65]/50'
                    }`}
                  >
                    {plan.popular && (
                      <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-[#159B65] text-white text-[11px] font-extrabold tracking-wider uppercase shadow-md flex items-center gap-1.5">
                        <Sparkles className="w-3 h-3" />
                        <span>Popular</span>
                      </div>
                    )}

                    <div className="space-y-6">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#159B65] px-2.5 py-0.5 rounded bg-white border border-[#DDE7E2]">
                          {plan.planCode || 'Membership Tier'}
                        </span>
                        <h3 className="text-2xl font-black text-[#26332D] mt-2.5">{plan.name}</h3>
                        <p className="text-xs text-[#4A5B53] mt-2 leading-relaxed min-h-[44px]">
                          {plan.description || 'A live subscription tier published by the platform administrator.'}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-[#DDE7E2]">
                        <div className="flex items-baseline gap-1">
                          <span className="text-4xl font-black text-[#26332D] tracking-tight">
                            {formatCurrency(price)}
                          </span>
                          <span className="text-xs text-[#4A5B53] font-medium">/ {billingCycle === 'annual' ? 'yr' : 'mo'}</span>
                        </div>
                        <p className="text-[11px] text-[#4A5B53] mt-1">
                          {billingCycle === 'annual' ? 'Annual billing cycle' : 'Monthly billing cycle'}
                        </p>
                      </div>

                      <div className="space-y-3 pt-4 border-t border-[#DDE7E2]">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#26332D]">Catalog features</p>
                        {plan.features.length === 0 ? (
                          <p className="text-xs text-[#4A5B53]">No features have been published for this tier.</p>
                        ) : (
                          <ul className="space-y-2.5">
                            {plan.features.map((feature, index) => (
                              <li key={`${plan.id}-feature-${index}`} className="flex items-start gap-2.5 text-xs text-[#4A5B53] leading-relaxed">
                                <span className="w-4 h-4 rounded-full bg-[#EBF7F1] flex items-center justify-center text-[#159B65] shrink-0 mt-0.5">
                                  <Check className="w-3 h-3 stroke-[3]" />
                                </span>
                                <span>{feature}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>

                    <div className="pt-7 mt-7 border-t border-[#DDE7E2]">
                      <Link
                        to={ctaLink}
                        className={`w-full py-3 px-4 rounded-xl text-center text-sm font-semibold transition-all block ${
                          plan.popular
                            ? 'bg-[#159B65] text-white hover:bg-[#118052] shadow-md'
                            : 'bg-white text-[#26332D] border border-[#DDE7E2] hover:bg-[#EBF7F1] hover:text-[#159B65]'
                        }`}
                      >
                        {user ? 'Manage Membership' : 'Get Started'}
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {plans.length > 0 && (
        <section className="py-16 sm:py-20 bg-[#F4F8F6] border-b border-[#DDE7E2]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl space-y-2 mb-10">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#DDE7E2] text-xs font-semibold text-[#159B65]">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Live Tier Comparison</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Compare published inclusions</h2>
              <p className="text-sm text-[#4A5B53]">
                This matrix is generated from the same catalog records used by the administrator and member portal.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {plans.map((plan) => (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => setSelectedPlanId(plan.id)}
                  className={`p-4 rounded-2xl border text-left text-xs font-bold transition ${
                    selectedPlanId === plan.id
                      ? 'bg-[#159B65] text-white border-[#159B65]'
                      : 'bg-white text-[#26332D] border-[#DDE7E2] hover:border-[#159B65]'
                  }`}
                >
                  {plan.name}
                </button>
              ))}
            </div>

            {selectedPlan && (
              <div className="mt-5 bg-white rounded-3xl border border-[#DDE7E2] shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-[#DDE7E2] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-extrabold text-[#26332D]">{selectedPlan.name}</h3>
                    <p className="text-xs text-[#4A5B53]">{selectedPlan.planCode || 'Membership Tier'}</p>
                  </div>
                  <span className="text-xl font-black text-[#159B65]">
                    {formatCurrency(planService.getPlanPrice(selectedPlan, billingCycle))}
                    <span className="text-xs text-[#4A5B53] font-medium ml-1">
                      / {billingCycle === 'annual' ? 'yr' : 'mo'}
                    </span>
                  </span>
                </div>
                <div className="divide-y divide-[#DDE7E2]">
                  {selectedPlan.features.length === 0 ? (
                    <p className="px-6 py-6 text-xs text-[#4A5B53]">No catalog features published for this tier.</p>
                  ) : (
                    selectedPlan.features.map((feature, index) => (
                      <div key={`${selectedPlan.id}-matrix-${index}`} className="px-6 py-3.5 flex items-center gap-3 text-xs text-[#4A5B53]">
                        <Check className="w-4 h-4 text-[#159B65] shrink-0" />
                        {feature}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      <section className="py-16 sm:py-20 bg-white border-b border-[#DDE7E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-7 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2] space-y-3">
            <ShieldCheck className="w-5 h-5 text-[#159B65]" />
            <h3 className="text-base font-bold">Catalog-driven pricing</h3>
            <p className="text-xs sm:text-sm text-[#4A5B53] leading-relaxed">
              Prices and features come from MongoDB, so published admin changes appear here after refresh.
            </p>
          </div>
          <div className="p-7 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2] space-y-3">
            <RefreshCw className="w-5 h-5 text-[#159B65]" />
            <h3 className="text-base font-bold">Instant plan transitions</h3>
            <p className="text-xs sm:text-sm text-[#4A5B53] leading-relaxed">
              Members can switch tiers in the user portal, where the membership and receipt are both recorded.
            </p>
          </div>
          <div className="p-7 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2] space-y-3">
            <CreditCard className="w-5 h-5 text-[#159B65]" />
            <h3 className="text-base font-bold">Transparent ledger</h3>
            <p className="text-xs sm:text-sm text-[#4A5B53] leading-relaxed">
              Every membership activation creates a transaction record visible in the user receipt history.
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-20 bg-[#F4F8F6] border-b border-[#DDE7E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-6">
            <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest font-bold text-[#159B65]">
              <HelpCircle className="w-3.5 h-3.5" />
              Honest Explanations
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Frequently Asked Pricing Questions</h2>
            <p className="text-sm text-[#4A5B53]">
              Everything you need to know about the live catalog, billing cycles, and plan transitions.
            </p>
          </div>
          <div className="lg:col-span-7 space-y-4">
            {faqs.map((faq, index) => (
              <div key={faq.q} className={`rounded-2xl border ${openFaqIndex === index ? 'bg-white border-[#159B65]' : 'bg-white border-[#DDE7E2]'}`}>
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(openFaqIndex === index ? null : index)}
                  className="w-full text-left p-5 flex items-start justify-between gap-4"
                  aria-expanded={openFaqIndex === index}
                >
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#F4F8F6] border border-[#DDE7E2] text-[#159B65]">
                      {faq.badge}
                    </span>
                    <h3 className="text-base font-bold">{faq.q}</h3>
                  </div>
                  <ChevronDown className={`w-4 h-4 shrink-0 mt-1 text-[#4A5B53] transition-transform ${openFaqIndex === index ? 'rotate-180' : ''}`} />
                </button>
                {openFaqIndex === index && (
                  <p className="px-5 pb-5 pt-1 text-sm text-[#4A5B53] border-t border-[#DDE7E2]">{faq.a}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-20 bg-white text-center">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Ready to begin your wellness transformation?</h2>
          <p className="text-base text-[#4A5B53]">
            Create your account to explore the complete fitness and nutrition tracking suite.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to={ctaLink}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl text-base font-semibold text-white bg-[#159B65] hover:bg-[#118052]"
            >
              {user ? 'Manage Membership' : 'Create Free Account'}
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl text-base font-semibold text-[#26332D] bg-[#F4F8F6] hover:bg-[#EBF7F1] border border-[#DDE7E2]"
            >
              Have Questions? Contact Us
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default PricingPage;
