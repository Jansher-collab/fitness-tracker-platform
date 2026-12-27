import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { authService } from '../../../services/authService';
import { useAuthStore } from '../../../store/authStore';
import { getErrorMessage } from '../../../utils/errorMessage';
import {
  Eye,
  EyeOff,
  LogIn,
  AlertCircle,
  Activity,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';

export const UserLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { setAuth } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);

  const handleResendVerification = async () => {
    if (!email.trim()) return;
    setResendLoading(true);
    setResendMessage(null);
    try {
      const res = await authService.resendVerification(email.trim().toLowerCase());
      setResendMessage(res.message || 'If the account exists, a new verification email has been sent.');
    } catch (err: unknown) {
      setResendMessage(
        getErrorMessage(err, 'Could not resend the verification email. Please try again later.')
      );
    } finally {
      setResendLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setNeedsVerification(false);
    setResendMessage(null);

    if (!email.trim() || !password) {
      setErrorMessage('Please fill in both email and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.login({
        email: email.trim().toLowerCase(),
        password,
        rememberMe,
      });

      if (res.success && res.data) {
        setAuth(res.data.user, res.data.tokens);
        const state = location.state as { from?: { pathname?: string } } | null;
        const from = state?.from?.pathname || '/user/dashboard';
        navigate(from, { replace: true });
      } else {
        setErrorMessage(res.message || 'Login failed.');
      }
    } catch (err) {
      const msg = getErrorMessage(err, 'Authentication failed.');
      setErrorMessage(msg);
      if (isAxiosError(err) && err.response?.data?.code === 'EMAIL_NOT_VERIFIED') {
        setNeedsVerification(true);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-[#DDE7E2] shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[560px]">
      {/* Left Column: Visual Brand Experience */}
      <div className="lg:col-span-5 bg-[#F4F8F6] border-b lg:border-b-0 lg:border-r border-[#DDE7E2] p-8 sm:p-10 flex flex-col justify-between">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EBF7F1] text-[#159B65] text-xs font-semibold mb-6">
            <Activity className="w-3.5 h-3.5" />
            <span>Welcome Back</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] tracking-tight leading-snug">
            Your daily fitness consistency starts here.
          </h2>

          <p className="text-sm text-[#4A5B53] mt-3 leading-relaxed">
            Access your workout calendar, active nutritional logs, body composition metrics, and private trainer communications.
          </p>

          <div className="mt-8 space-y-3.5">
            <div className="flex items-center gap-3 p-3 bg-white rounded-xl border border-[#DDE7E2]">
              <div className="w-8 h-8 rounded-lg bg-[#EBF7F1] text-[#159B65] flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div className="text-xs">
                <span className="font-bold text-[#26332D] block">Real-Time Progression</span>
                <span className="text-[#4A5B53]">Sync seamlessly with your workout history</span>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-white rounded-xl border border-[#DDE7E2]">
              <div className="w-8 h-8 rounded-lg bg-[#EBF7F1] text-[#159B65] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="text-xs">
                <span className="font-bold text-[#26332D] block">Secure RBAC Session</span>
                <span className="text-[#4A5B53]">Bank-grade JWT cryptographic verification</span>
              </div>
            </div>
          </div>
        </div>

        {/* Portal Switching Hint */}
        <div className="mt-8 pt-6 border-t border-[#DDE7E2] text-xs text-[#4A5B53] flex flex-col gap-2">
          <span>Looking for management portals?</span>
          <div className="flex items-center gap-3">
            <Link to="/trainer/login" className="font-semibold text-[#159B65] hover:underline">
              Trainer Portal &rarr;
            </Link>
            <span className="text-[#DDE7E2]">|</span>
            <Link to="/admin/login" className="font-semibold text-[#26332D] hover:underline">
              Admin Console &rarr;
            </Link>
          </div>
        </div>
      </div>

      {/* Right Column: User Login Form */}
      <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between">
        <div>
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-[#26332D] tracking-tight">
              Sign In to Your Account
            </h1>
            <p className="text-xs sm:text-sm text-[#4A5B53] mt-1">
              Enter your verified email and password to access your wellness dashboard.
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

          {needsVerification && (
            <div className="mb-6 p-4 rounded-xl bg-[#EBF7F1] border border-[#DDE7E2]">
              <p className="text-xs text-[#26332D] leading-relaxed">
                Your email address is not verified yet. Verify it to unlock your dashboard.
              </p>
              {resendMessage && (
                <p className="text-xs text-[#4A5B53] mt-2">{resendMessage}</p>
              )}
              <button
                type="button"
                onClick={() => void handleResendVerification()}
                disabled={resendLoading || !email.trim()}
                className="mt-3 inline-flex items-center justify-center px-4 py-2 rounded-lg text-xs font-semibold text-[#26332D] bg-white border border-[#DDE7E2] hover:bg-[#F4F8F6] transition-colors disabled:opacity-50"
              >
                {resendLoading ? 'Sending...' : 'Resend Verification Email'}
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="user-email" className="block text-xs font-bold text-[#26332D] mb-1.5">
                Email Address
              </label>
              <input
                id="user-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-4 py-2.5 rounded-xl border border-[#DDE7E2] text-sm text-[#26332D] placeholder-[#4A5B53] focus:outline-none focus:border-[#159B65] focus:ring-2 focus:ring-[#159B65]/10"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="user-password" className="block text-xs font-bold text-[#26332D]">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-[#159B65] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="user-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your account password"
                  className="w-full px-4 py-2.5 pr-11 rounded-xl border border-[#DDE7E2] text-sm text-[#26332D] placeholder-[#4A5B53] focus:outline-none focus:border-[#159B65] focus:ring-2 focus:ring-[#159B65]/10"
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
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-[#DDE7E2] text-[#159B65] focus:ring-[#159B65]"
                />
                <span className="text-xs text-[#4A5B53]">Remember my session</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#159B65] hover:bg-[#159B65] shadow-sm transition-all duration-200 hover:shadow-md disabled:opacity-50 mt-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <LogIn className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Registration CTA Link */}
        <div className="mt-8 pt-6 border-t border-[#DDE7E2] text-center">
          <p className="text-xs text-[#4A5B53]">
            Don't have an account yet?{' '}
            <Link to="/register" className="font-semibold text-[#159B65] hover:underline inline-flex items-center gap-1">
              <span>Register new account</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default UserLoginPage;
