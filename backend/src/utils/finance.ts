import { PaymentsDocument } from '../modules/payments/models/payments.model';
import { SubscriptionsDocument } from '../modules/subscriptions/models/subscriptions.model';

export type AnalyticsPeriod = '7d' | '30d' | '90d' | '1y';

export const SETTLED_PAYMENT_STATUSES = ['paid', 'completed', 'succeeded'] as const;

export function getPeriodStartDate(period: string | undefined): {
  period: AnalyticsPeriod;
  days: number;
  startDate: Date;
} {
  const normalized = String(period || '30d').toLowerCase();
  if (normalized === '7d') {
    return { period: '7d', days: 7, startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) };
  }
  if (normalized === '90d') {
    return { period: '90d', days: 90, startDate: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) };
  }
  if (normalized === '1y') {
    return { period: '1y', days: 365, startDate: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000) };
  }
  return { period: '30d', days: 30, startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) };
}

export function extractPaymentAmount(payment: Partial<PaymentsDocument> | Record<string, any>): number {
  const meta = (payment as any)?.metadata || {};
  const candidates = [meta.amount, meta.grossAmount, meta.price, meta.total];
  for (const candidate of candidates) {
    if (typeof candidate === 'number' && Number.isFinite(candidate) && candidate >= 0) {
      return candidate;
    }
    if (typeof candidate === 'string' && candidate.trim() !== '' && !Number.isNaN(Number(candidate))) {
      const parsed = Number(candidate);
      if (parsed >= 0) return parsed;
    }
  }
  return 0;
}

export function isSettledPaymentStatus(status?: string): boolean {
  const normalized = String(status || '').toLowerCase();
  return (SETTLED_PAYMENT_STATUSES as readonly string[]).includes(normalized);
}

export function deduplicatePayments<T extends { _id?: any; metadata?: Record<string, any> }>(
  payments: T[]
): T[] {
  const seen = new Set<string>();
  const unique: T[] = [];
  for (const p of payments) {
    const ref =
      p.metadata?.transactionId ||
      p.metadata?.stripePaymentIntentId ||
      p._id?.toString();
    const key = ref ? String(ref) : undefined;
    if (key && seen.has(key)) {
      continue;
    }
    if (key) {
      seen.add(key);
    }
    unique.push(p);
  }
  return unique;
}

export function extractSubscriptionMonthlyPrice(
  sub: Partial<SubscriptionsDocument> | Record<string, any>
): number {
  const meta = (sub as any)?.metadata || {};
  const raw =
    typeof meta.priceMonthly === 'number'
      ? meta.priceMonthly
      : typeof meta.price === 'number'
      ? meta.price
      : typeof meta.amount === 'number'
      ? meta.amount
      : Number(meta.priceMonthly || meta.price || 0);
  return Number.isFinite(raw) && raw >= 0 ? raw : 0;
}

export function isRecurringActiveSubscription(
  sub: Partial<SubscriptionsDocument> | Record<string, any>
): boolean {
  const status = String((sub as any)?.status || '').toLowerCase();
  return status === 'active';
}

export function categorizeRevenueChannel(
  payment: Partial<PaymentsDocument> | Record<string, any>
): 'Subscriptions' | 'Personal Coaching' | 'Challenge Passes & Other' {
  const meta = (payment as any)?.metadata || {};
  const combined = `${(payment as any)?.name || ''} ${(payment as any)?.title || ''} ${
    meta.type || ''
  } ${meta.planName || ''}`.toLowerCase();

  if (
    payment.trainerId ||
    combined.includes('coach') ||
    combined.includes('session') ||
    combined.includes('booking') ||
    combined.includes('consultation') ||
    combined.includes('pt ')
  ) {
    return 'Personal Coaching';
  }
  if (
    combined.includes('plan') ||
    combined.includes('subscription') ||
    combined.includes('pro ') ||
    combined.includes('elite') ||
    combined.includes('starter') ||
    combined.includes('membership')
  ) {
    return 'Subscriptions';
  }
  return 'Challenge Passes & Other';
}
