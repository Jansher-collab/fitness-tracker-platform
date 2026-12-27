/** Shared, exact-value finance helpers. Never substitute placeholder amounts. */
export const SETTLED_PAYMENT_STATUSES = ['paid', 'completed', 'succeeded'] as const;

export function getPaymentAmount(recordInput: unknown): number {
  const record = (
    recordInput && typeof recordInput === 'object' ? recordInput : {}
  ) as Record<string, unknown>;
  const rawMetadata = record?.metadata;
  const meta: Record<string, unknown> =
    rawMetadata && typeof rawMetadata === 'object' ? (rawMetadata as Record<string, unknown>) : {};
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

export function isSettledPayment(status?: string): boolean {
  const normalized = String(status || '').toLowerCase().trim();
  return (SETTLED_PAYMENT_STATUSES as readonly string[]).includes(normalized);
}

export type PaymentStatusGroup = 'settled' | 'pending' | 'failed' | 'refunded' | 'other';

export function getPaymentStatusGroup(status?: string): PaymentStatusGroup {
  const normalized = String(status || '').toLowerCase().trim();
  if (normalized === 'refunded' || normalized === 'chargeback') return 'refunded';
  if (isSettledPayment(normalized)) return 'settled';
  if (['pending', 'processing', 'active', 'authorized'].includes(normalized)) return 'pending';
  if (['failed', 'declined', 'error'].includes(normalized)) return 'failed';
  return 'other';
}

export function formatCurrency(amount: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency || 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
}
