import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { authService } from '../../../services/authService';
import { getErrorMessage } from '../../../utils/errorMessage';
import {
  Mail,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Send,
  ShieldCheck,
} from 'lucide-react';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email)) {
      setErrorMessage('Please provide a valid registered email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.forgotPassword({ email: email.trim().toLowerCase() });
      setSubmitted(true);
      setFeedbackMessage(res.message || 'Password reset link dispatched.');
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Unable to process reset request.'));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    setErrorMessage(null);
    try {
      await authService.forgotPassword({ email: email.trim().toLowerCase() });
      setFeedbackMessage('A fresh reset request was submitted. If the account exists, check your inbox shortly.');
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Could not resend reset link.'));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white rounded-3xl border border-[#DDE7E2] p-8 sm:p-10 shadow-sm">
      <div className="text-center mb-8">
        <div className="w-12 h-12 rounded-2xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center mx-auto mb-4 shadow-sm">
          <Mail className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-bold text-[#26332D] tracking-tight">
          Forgot Password
        </h1>
        <p className="text-xs sm:text-sm text-[#4A5B53] mt-2 leading-relaxed">
          Enter the email associated with your account, and we'll send you a secure verification link to reset your credentials.
        </p>
      </div>

      {errorMessage && (
        <div className="mb-6 p-4 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-[#26332D] shrink-0 mt-0.5" />
          <div className="text-xs text-[#26332D] leading-relaxed font-medium">
            {errorMessage}
          </div>
        </div>
      )}

      {submitted ? (
        <div className="space-y-6">
          <div className="p-5 rounded-2xl bg-[#EBF7F1] border border-[#159B65]/20 text-center">
            <CheckCircle2 className="w-8 h-8 text-[#159B65] mx-auto mb-2" />
            <h3 className="text-sm font-bold text-[#26332D]">Request Received</h3>
            <p className="text-xs text-[#4A5B53] mt-1.5 leading-relaxed">
              If an account with <strong>{email}</strong> exists, reset instructions have been sent. Check your inbox and spam folder.
            </p>
          </div>

          {feedbackMessage && (
            <p className="text-xs text-center text-[#159B65] font-medium">{feedbackMessage}</p>
          )}

          <div className="space-y-3">
            <button
              onClick={handleResend}
              disabled={resending}
              className="w-full flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#26332D] hover:bg-[#F4F8F6] transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
              <span>{resending ? 'Resending Link...' : 'Resend Reset Link'}</span>
            </button>

            <Link
              to="/login"
              className="w-full flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-[#159B65] hover:bg-[#159B65] shadow-sm transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Sign In</span>
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="forgot-email" className="block text-xs font-bold text-[#26332D] mb-1.5">
              Account Email Address
            </label>
            <input
              id="forgot-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full px-4 py-2.5 rounded-xl border border-[#DDE7E2] text-sm text-[#26332D] placeholder-[#4A5B53] focus:outline-none focus:border-[#159B65] focus:ring-2 focus:ring-[#159B65]/10"
            />
          </div>

          <div className="p-3 bg-[#F4F8F6] rounded-xl border border-[#DDE7E2] flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#159B65] shrink-0 mt-0.5" />
            <p className="text-[11px] text-[#4A5B53] leading-relaxed">
              For security, reset tokens expire after 60 minutes. Check spam or promotions if not visible within 2 minutes.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#159B65] hover:bg-[#159B65] shadow-sm transition-all duration-200 hover:shadow-md disabled:opacity-50"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Dispatching Token...</span>
              </>
            ) : (
              <>
                <span>Send Reset Link</span>
                <Send className="w-4 h-4" />
              </>
            )}
          </button>

          <div className="text-center pt-4 border-t border-[#DDE7E2]">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A5B53] hover:text-[#159B65] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Sign In</span>
            </Link>
          </div>
        </form>
      )}
    </div>
  );
};

export default ForgotPasswordPage;
