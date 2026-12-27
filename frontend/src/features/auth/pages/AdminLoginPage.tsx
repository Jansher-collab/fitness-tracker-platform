import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authService } from '../../../services/authService';
import { useAuthStore } from '../../../store/authStore';
import { getErrorMessage } from '../../../utils/errorMessage';
import {
  ShieldAlert,
  Eye,
  EyeOff,
  AlertCircle,
  ShieldCheck,
  Key,
  ArrowRight,
  Terminal,
} from 'lucide-react';

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email.trim() || !password) {
      setErrorMessage('Please provide both administrator email and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.adminLogin({
        email: email.trim().toLowerCase(),
        password,
      });

      if (res.success && res.data) {
        setAuth(res.data.user, res.data.tokens);
        navigate('/admin/dashboard', { replace: true });
      } else {
        setErrorMessage(res.message || 'Administrative authentication failed.');
      }
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Invalid administrative credentials.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-[#DDE7E2] shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[540px]">
      {/* Left Column: Security & Compliance Overview */}
      <div className="lg:col-span-5 bg-[#F4F8F6] border-b lg:border-b-0 lg:border-r border-[#DDE7E2] p-8 sm:p-10 flex flex-col justify-between">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#26332D] text-white text-xs font-semibold mb-6">
            <ShieldAlert className="w-3.5 h-3.5 text-[#159B65]" />
            <span>Root System Authority</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] tracking-tight leading-snug">
            Administrative Management Console
          </h2>

          <p className="text-sm text-[#4A5B53] mt-3 leading-relaxed">
            Restricted access portal for authorized platform operations, user moderation, trainer accreditation, and global settings.
          </p>

          <div className="mt-8 space-y-3.5">
            <div className="flex items-start gap-3 p-3.5 bg-white rounded-xl border border-[#DDE7E2]">
              <div className="w-8 h-8 rounded-lg bg-[#EBF7F1] text-[#159B65] flex items-center justify-center shrink-0 mt-0.5">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="text-xs">
                <span className="font-bold text-[#26332D] block">Single Administrator Policy</span>
                <span className="text-[#4A5B53]">Provisioned securely during system setup; public registration disabled.</span>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5 bg-white rounded-xl border border-[#DDE7E2]">
              <div className="w-8 h-8 rounded-lg bg-[#EBF7F1] text-[#159B65] flex items-center justify-center shrink-0 mt-0.5">
                <Terminal className="w-4 h-4" />
              </div>
              <div className="text-xs">
                <span className="font-bold text-[#26332D] block">Brute-Force Lockout Defense</span>
                <span className="text-[#4A5B53]">Consecutive failed attempts trigger automated timed access suspension.</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-[#DDE7E2]">
          <p className="text-xs text-[#4A5B53]">
            Default provisioned administrator: <code className="font-mono text-[#26332D] bg-white px-1.5 py-0.5 rounded border border-[#DDE7E2]">admin@fitnesstracker.local</code>
          </p>
        </div>
      </div>

      {/* Right Column: Admin Auth Form */}
      <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between">
        <div>
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#159B65] animate-pulse" />
              <span className="text-xs font-bold uppercase tracking-wider text-[#159B65]">
                System Administrator Portal
              </span>
            </div>
            <h1 className="text-2xl font-bold text-[#26332D] tracking-tight">
              Administrator Login
            </h1>
            <p className="text-xs sm:text-sm text-[#4A5B53] mt-1">
              Provide your provisioned root credentials to initialize administrative session.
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

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#26332D] mb-1.5">
                Administrator Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@fitnesstracker.local"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#DDE7E2] text-sm text-[#26332D] placeholder-[#4A5B53] focus:outline-none focus:border-[#159B65] focus:ring-2 focus:ring-[#159B65]/10"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#26332D] mb-1.5">
                Master Security Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter administrator password"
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

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#26332D] hover:bg-[#26332D] shadow-sm transition-all duration-200 hover:shadow-md disabled:opacity-50 mt-4"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <>
                  <span>Authenticate Administrator</span>
                  <Key className="w-4 h-4 text-[#159B65]" />
                </>
              )}
            </button>
          </form>
        </div>

        {/* User Portal Link */}
        <div className="mt-8 pt-6 border-t border-[#DDE7E2] text-center">
          <p className="text-xs text-[#4A5B53]">
            Not an administrator?{' '}
            <Link to="/login" className="font-semibold text-[#159B65] hover:underline inline-flex items-center gap-1">
              <span>Return to Member Sign In</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default AdminLoginPage;
