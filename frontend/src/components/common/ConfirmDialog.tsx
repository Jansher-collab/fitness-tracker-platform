import React, { useCallback, useEffect, useId, useRef } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'primary' | 'danger';
  loading?: boolean;
  disableConfirm?: boolean;
  icon?: React.ReactNode | null;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
  children?: React.ReactNode;
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'primary',
  loading = false,
  disableConfirm = false,
  icon,
  onConfirm,
  onCancel,
  children,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCancelRef = useRef(onCancel);
  const onConfirmRef = useRef(onConfirm);
  const loadingRef = useRef(loading);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    onCancelRef.current = onCancel;
    onConfirmRef.current = onConfirm;
    loadingRef.current = loading;
  }, [onCancel, onConfirm, loading]);

  const requestCancel = useCallback(() => {
    if (!loadingRef.current) onCancelRef.current();
  }, []);

  useEffect(() => {
    if (!open) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const frame = window.requestAnimationFrame(() => {
      const focusables = dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      (focusables?.[0] || dialogRef.current)?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        requestCancel();
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusables = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      if (focusables.length === 0) {
        event.preventDefault();
        dialogRef.current.focus();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [open, requestCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#26332D]/55 backdrop-blur-sm p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestCancel();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        className="w-full max-w-md rounded-3xl border border-[#DDE7E2] bg-white p-6 shadow-2xl outline-none animate-scale-up"
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#DDE7E2]">
          <div className="flex items-start gap-3">
            {icon !== null && (
              <span
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  tone === 'danger' ? 'bg-[#F4F8F6] text-[#26332D]' : 'bg-[#EBF7F1] text-[#159B65]'
                }`}
              >
                {icon ?? <AlertTriangle className="h-[18px] w-[18px]" aria-hidden="true" />}
              </span>
            )}
            <div>
              <h2 id={titleId} className="text-base font-bold text-[#26332D]">
                {title}
              </h2>
              {description && (
                <p id={descriptionId} className="mt-1 text-xs leading-relaxed text-[#4A5B53]">
                  {description}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={requestCancel}
            aria-label="Close dialog"
            className="rounded-lg p-1 text-[#4A5B53] transition hover:bg-[#F4F8F6] focus:outline-none focus:ring-2 focus:ring-[#159B65]"
          >
            <X className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
        </div>

        {children && <div className="py-4">{children}</div>}

        <div className="flex flex-col-reverse gap-2 border-t border-[#DDE7E2] pt-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={requestCancel}
            disabled={loading}
            className="rounded-xl border border-[#DDE7E2] bg-white px-4 py-2.5 text-xs font-bold text-[#26332D] transition hover:bg-[#F4F8F6] focus:outline-none focus:ring-2 focus:ring-[#159B65] disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => void onConfirmRef.current()}
            disabled={loading || disableConfirm}
            className={`rounded-xl px-5 py-2.5 text-xs font-bold text-white transition focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
              tone === 'danger'
                ? 'bg-[#26332D] hover:bg-[#159B65] focus:ring-[#26332D]'
                : 'bg-[#159B65] hover:bg-[#159B65] focus:ring-[#159B65]'
            }`}
          >
            {loading ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialog;
