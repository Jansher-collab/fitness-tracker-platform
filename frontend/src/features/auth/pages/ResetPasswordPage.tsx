import React, { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { authService } from '../../../services/authService';
import { getErrorMessage } from '../../../utils/errorMessage';
import {
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';

export const ResetPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const tokenFromUrl = searchParams.get('token') || '';
  const [token, setToken] = useState(tokenFromUrl);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Password score
  const getPasswordStrength = (pass: string) => {
    let score = 0;
    if (pass.length >= 8) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[a-z]/.test(pass)) score++;
    if (/\d/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;
    return score;
  };

  const passwordScore = getPasswordStrength(newPassword);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!token.trim()) {
      setErrorMessage('Missing password reset token. Please use the link received in your email.');
      return;
    }

    if (newPassword.length < 8) {
      setErrorMessage('Password must be at least 8 characters.');
      return;
    }

    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(newPassword)) {
      setErrorMessage('Password must include uppercase, lowercase, and numeric characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.resetPassword({
        token: token.trim(),
        newPassword,
        confirmPassword,
      });

      if (res.success) {
        setSuccess(true);
        setTimeout(() => {
          navigate('/login');
        }, 3000);
      } else {
        setErrorMessage(res.message || 'Failed to reset password.');
      }
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Reset token is invalid or expired.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white rounded-3xl border border-[#DDE7E2] p-8 sm:p-10 shadow-sm">
      <div className="text-center mb-8">
        <div className="w-12 h-12 rounded-2xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center mx-auto mb-4 shadow-sm">
          <KeyRound className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-bold text-[#26332D] tracking-tight">
          Create New Password
        </h1>
        <p className="text-xs sm:text-sm text-[#4A5B53] mt-2 leading-relaxed">
          Choose a secure, strong password to regain access to your account.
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

      {success ? (
        <div className="text-center space-y-5">
          <div className="p-6 rounded-2xl bg-[#EBF7F1] border border-[#159B65]/20">
            <CheckCircle2 className="w-10 h-10 text-[#159B65] mx-auto mb-3" />
            <h3 className="text-base font-bold text-[#26332D]">Password Updated Successfully!</h3>
            <p className="text-xs text-[#4A5B53] mt-1.5 leading-relaxed">
              Your credentials have been securely updated. Redirecting you to login...
            </p>
          </div>

          <Link
            to="/login"
            className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#159B65] hover:bg-[#159B65] shadow-sm transition-all"
          >
            <span>Sign In Immediately</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {!tokenFromUrl && (
            <div>
              <label className="block text-xs font-bold text-[#26332D] mb-1.5">
                Reset Verification Token
              </label>
              <input
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Paste token from reset email"
                className="w-full px-4 py-2.5 rounded-xl border border-[#DDE7E2] text-sm text-[#26332D] font-mono focus:outline-none focus:border-[#159B65]"
              />
            </div>
          )}

          <div>
            <label htmlFor="reset-new-password" className="block text-xs font-bold text-[#26332D] mb-1.5">
              New Password
            </label>
            <div className="relative">
              <input
                id="reset-new-password"
                type={showPassword ? 'text' : 'password'}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full px-4 py-2.5 pr-11 rounded-xl border border-[#DDE7E2] text-sm text-[#26332D] focus:outline-none focus:border-[#159B65] focus:ring-2 focus:ring-[#159B65]/10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-3 text-[#4A5B53] hover:text-[#26332D]"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {/* Strength Indicator */}
            {newPassword && (
              <div className="mt-2">
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((lvl) => (
                    <div
                      key={lvl}
                      className={`h-1.5 flex-1 rounded-full ${
                        passwordScore >= lvl ? 'bg-[#159B65]' : 'bg-[#DDE7E2]'
                      }`}
                    />
                  ))}
                </div>
                <p className="text-[11px] text-[#4A5B53] mt-1">
                  Strength:{' '}
                  {passwordScore <= 2
                    ? 'Weak'
                    : passwordScore <= 4
                    ? 'Moderate'
                    : 'Strong & Secure'}
                </p>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="reset-confirm-password" className="block text-xs font-bold text-[#26332D] mb-1.5">
              Confirm New Password
            </label>
            <div className="relative">
              <input
                id="reset-confirm-password"
                type={showConfirmPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-type new password"
                className="w-full px-4 py-2.5 pr-11 rounded-xl border border-[#DDE7E2] text-sm text-[#26332D] focus:outline-none focus:border-[#159B65] focus:ring-2 focus:ring-[#159B65]/10"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3.5 top-3 text-[#4A5B53] hover:text-[#26332D]"
                aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="p-3 bg-[#F4F8F6] rounded-xl border border-[#DDE7E2] flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#159B65] shrink-0 mt-0.5" />
            <p className="text-[11px] text-[#4A5B53] leading-relaxed">
              Your new password will be saved securely. You can review account sessions from Account Security.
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
                <span>Updating Password...</span>
              </>
            ) : (
              <>
                <span>Save New Password</span>
                <CheckCircle2 className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
};

export default ResetPasswordPage;
