import { apiClient } from './apiClient';

export type BillingCycle = 'monthly' | 'annual';

/** A live subscription tier definition from MongoDB `subscriptions`. */
export interface CatalogPlan {
  id: string;
  name: string;
  title: string;
  description: string;
  status: string;
  planCode: string;
  priceMonthly: number;
  priceAnnual: number;
  billingInterval: string;
  features: string[];
  popular: boolean;
}

function toNumber(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) return value;
  if (typeof value === 'string' && value.trim() !== '' && !Number.isNaN(Number(value))) {
    const parsed = Number(value);
    if (parsed >= 0) return parsed;
  }
  return 0;
}

interface RawPlanRecord {
  _id?: string;
  id?: string;
  name?: string;
  title?: string;
  description?: string;
  status?: string;
  metadata?: {
    planCode?: string;
    priceMonthly?: number | string;
    price?: number | string;
    amount?: number | string;
    priceAnnual?: number | string;
    priceYearly?: number | string;
    billingInterval?: string;
    interval?: string;
    features?: unknown;
    popular?: boolean;
    [key: string]: unknown;
  };
}

function mapPlan(record: RawPlanRecord): CatalogPlan {
  const meta = record?.metadata || {};
  return {
    id: String(record._id || record.id || ''),
    name: record.name || record.title || 'Membership Plan',
    title: record.title || record.name || 'Membership Plan',
    description: record.description || '',
    status: record.status || 'active',
    planCode: meta.planCode || '',
    priceMonthly: toNumber(meta.priceMonthly ?? meta.price ?? meta.amount ?? 0),
    priceAnnual: toNumber(meta.priceAnnual ?? meta.priceYearly ?? meta.price ?? meta.amount ?? 0),
    billingInterval: meta.billingInterval || meta.interval || 'monthly',
    features: Array.isArray(meta.features) ? meta.features.filter(Boolean) : [],
    popular: Boolean(meta.popular),
  };
}

export const planService = {
  async getCatalogPlans(includeInactive = false): Promise<CatalogPlan[]> {
    const res = await apiClient.get('/subscriptions', {
      params: { catalog: 'true', limit: 200 },
    });
    const data = Array.isArray(res.data?.data) ? res.data.data : [];
    return data
      .map((record: RawPlanRecord) => mapPlan(record))
      .filter((plan: CatalogPlan) => plan.id && (includeInactive || plan.status === 'active'));
  },

  getPlanPrice(plan: CatalogPlan, cycle: BillingCycle): number {
    return cycle === 'annual' ? plan.priceAnnual : plan.priceMonthly;
  },
};
