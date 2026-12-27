import { isAxiosError } from 'axios';

/**
 * Extract a user-facing message from a caught error value.
 *
 * Preserves the app's existing convention:
 * - server-provided `response.data.message` when available,
 * - `networkFallback` for request-sent-but-no-response failures,
 * - `fallback` for every other case.
 */
export function getErrorMessage(error: unknown, fallback: string, networkFallback?: string): string {
  if (isAxiosError(error)) {
    const data = error.response?.data as { message?: string } | null | undefined;
    if (data?.message) return data.message;
    if (networkFallback && error.request && !error.response) return networkFallback;
  } else if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { data?: { message?: string } } }).response;
    if (typeof response?.data?.message === 'string' && response.data.message) {
      return response.data.message;
    }
  }
  return fallback;
}
