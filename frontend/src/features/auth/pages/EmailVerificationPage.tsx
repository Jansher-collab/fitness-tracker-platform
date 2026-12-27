import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { authService } from '../../../services/authService';
import { getErrorMessage } from '../../../utils/errorMessage';
import { CheckCircle2, AlertCircle, ArrowRight, MailCheck } from 'lucide-react';

export const EmailVerificationPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const [loading, setLoading] = useState(Boolean(token));
  const [success, setSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    token ? null : 'Missing email verification token.'
  );
  const [resendEmail, setResendEmail] = useState('');
  const [resendLoading, setResendLoading] = useState(false);
  const [resendStatus, setResendStatus] = useState<string | null>(null);

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = resendEmail.trim().toLowerCase();
    if (!email) return;
    setResendLoading(true);
    setResendStatus(null);
    try {
      const res = await authService.resendVerification(email);
      setResendStatus(
        res.message || 'If an unverified account exists with that email, a verification link has been sent.'
      );
    } catch (err) {
      setResendStatus(
        getErrorMessage(err, 'Could not resend verification email right now. Please try again later.')
      );
    } finally {
      setResendLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      return;
    }

    let active = true;
    const verify = async () => {
      try {
        const res = await authService.verifyEmail(token);
        if (!active) return;
        if (res.success) {
          setSuccess(true);
        } else {
          setErrorMessage(res.message || 'Verification link expired or invalid.');
        }
      } catch (err) {
        if (!active) return;
        setErrorMessage(getErrorMessage(err, 'Verification link expired or invalid.'));
      } finally {
        if (active) setLoading(false);
      }
    };

    void verify();
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <div className="max-w-md mx-auto bg-white rounded-3xl border border-[#DDE7E2] p-8 sm:p-10 shadow-sm text-center">
      <div className="w-12 h-12 rounded-2xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center mx-auto mb-4 shadow-sm">
        <MailCheck className="w-6 h-6" />
      </div>

      <h1 className="text-2xl font-bold text-[#26332D] tracking-tight mb-2">
        Email Verification
      </h1>

      {loading && (
        <div className="py-8">
          <div className="w-8 h-8 border-3 border-[#159B65] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-[#4A5B53]">Verifying your email token with server...</p>
        </div>
      )}

      {!loading && success && (
        <div className="space-y-6">
          <div className="p-5 rounded-2xl bg-[#EBF7F1] border border-[#159B65]/20 text-center">
            <CheckCircle2 className="w-8 h-8 text-[#159B65] mx-auto mb-2" />
            <h3 className="text-sm font-bold text-[#26332D]">Account Successfully Verified!</h3>
            <p className="text-xs text-[#4A5B53] mt-1.5 leading-relaxed">
              Your email has been confirmed. Your account now has full access to all platform features.
            </p>
          </div>

          <Link
            to="/login"
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#159B65] hover:bg-[#159B65] shadow-sm transition-all"
          >
            <span>Proceed to Sign In</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      {!loading && errorMessage && (
        <div className="space-y-6">
          <div className="p-5 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2] text-center">
            <AlertCircle className="w-8 h-8 text-[#26332D] mx-auto mb-2" />
            <h3 className="text-sm font-bold text-[#26332D]">Verification Failed</h3>
            <p className="text-xs text-[#26332D] mt-1.5 leading-relaxed">{errorMessage}</p>
          </div>

          <div className="flex flex-col gap-2">
            <Link
              to="/login"
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#159B65] hover:bg-[#118052] shadow-sm transition-all"
            >
              <span>Back to Sign In</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <form onSubmit={handleResend} className="pt-4 border-t border-[#DDE7E2] text-left space-y-2.5">
            <label htmlFor="resend-verify-email" className="block text-xs font-bold text-[#26332D]">
              Need a fresh verification link?
            </label>
            <div className="flex gap-2">
              <input
                id="resend-verify-email"
                type="email"
                required
                value={resendEmail}
                onChange={(e) => setResendEmail(e.target.value)}
                placeholder="Enter your registered email"
                className="flex-1 px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs text-[#26332D] focus:outline-none focus:border-[#159B65]"
              />
              <button
                type="submit"
                disabled={resendLoading || !resendEmail.trim()}
                className="px-4 py-2 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] text-xs font-bold text-[#159B65] hover:bg-[#EBF7F1] disabled:opacity-50"
              >
                {resendLoading ? 'Sending...' : 'Resend'}
              </button>
            </div>
            {resendStatus && (
              <p className="text-[11px] text-[#4A5B53] leading-relaxed">{resendStatus}</p>
            )}
          </form>
        </div>
      )}
    </div>
  );
};

export default EmailVerificationPage;
