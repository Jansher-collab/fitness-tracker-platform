import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { authService } from '../../../services/authService';
import { useAuthStore } from '../../../store/authStore';
import { getErrorMessage } from '../../../utils/errorMessage';
import {
  Award,
  Eye,
  EyeOff,
  LogIn,
  AlertCircle,
  Clock,
  XCircle,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';

export const TrainerLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<{
    type: 'pending' | 'rejected';
    message: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusNotice(null);

    if (!email.trim() || !password) {
      setErrorMessage('Please enter both trainer email and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.trainerLogin({
        email: email.trim().toLowerCase(),
        password,
      });

      if (res.success && res.data) {
        setAuth(res.data.user, res.data.tokens);
        navigate('/trainer/dashboard', { replace: true });
      } else {
        setErrorMessage(res.message || 'Trainer authentication failed.');
      }
    } catch (err) {
      const status = isAxiosError(err)
        ? err.response?.status
        : typeof err === 'object' && err !== null && 'response' in err
          ? (err as { response?: { status?: number } }).response?.status
          : undefined;
      const msg = getErrorMessage(err, 'Invalid trainer credentials.');

      if (status === 403 && /pending/i.test(msg)) {
        setStatusNotice({
          type: 'pending',
          message: msg,
        });
      } else if (status === 403 && /rejected/i.test(msg)) {
        setStatusNotice({
          type: 'rejected',
          message: msg,
        });
      } else {
        setErrorMessage(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-[#DDE7E2] shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[560px]">
      {/* Left Column: Trainer Visual & Professional Standards */}
      <div className="lg:col-span-5 bg-[#F4F8F6] border-b lg:border-b-0 lg:border-r border-[#DDE7E2] p-8 sm:p-10 flex flex-col justify-between">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EBF7F1] text-[#159B65] text-xs font-semibold mb-6">
            <Award className="w-3.5 h-3.5" />
            <span>Certified Fitness Instructors</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] tracking-tight leading-snug">
            Trainer Coaching & Consultation Station
          </h2>

          <p className="text-sm text-[#4A5B53] mt-3 leading-relaxed">
            Manage your client roster, prescribe customized workout routines, track nutrition compliance, and coordinate 1-on-1 virtual consultations.
          </p>

          <div className="mt-8 space-y-3.5">
            <div className="flex items-start gap-3 p-3.5 bg-white rounded-xl border border-[#DDE7E2]">
              <div className="w-8 h-8 rounded-lg bg-[#EBF7F1] text-[#159B65] flex items-center justify-center shrink-0 mt-0.5">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="text-xs">
                <span className="font-bold text-[#26332D] block">Admin-Vetted Certification</span>
                <span className="text-[#4A5B53]">All instructor accounts undergo credential review before public roster listing.</span>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5 bg-white rounded-xl border border-[#DDE7E2]">
              <div className="w-8 h-8 rounded-lg bg-[#EBF7F1] text-[#159B65] flex items-center justify-center shrink-0 mt-0.5">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div className="text-xs">
                <span className="font-bold text-[#26332D] block">Client Monitoring Tools</span>
                <span className="text-[#4A5B53]">Direct visibility into client workout adherence and daily caloric logs.</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-[#DDE7E2]">
          <p className="text-xs text-[#4A5B53]">
            Need help with your trainer accreditation? <Link to="/contact" className="text-[#159B65] font-semibold hover:underline">Contact Trainer Support</Link>
          </p>
        </div>
      </div>

      {/* Right Column: Trainer Auth Form */}
      <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between">
        <div>
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-[#26332D] tracking-tight">
              Trainer Portal Sign In
            </h1>
            <p className="text-xs sm:text-sm text-[#4A5B53] mt-1">
              Authenticate with your verified instructor credentials to access the coaching portal.
            </p>
          </div>

          {/* Regular Error */}
          {errorMessage && (
            <div className="mb-6 p-4 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-[#26332D] shrink-0 mt-0.5" />
              <div className="text-xs text-[#26332D] leading-relaxed font-medium">
                {errorMessage}
              </div>
            </div>
          )}

          {/* Pending Status Banner */}
          {statusNotice?.type === 'pending' && (
            <div className="mb-6 p-5 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2]">
              <div className="flex items-center gap-2.5 text-[#159B65] font-bold text-sm mb-1.5">
                <Clock className="w-5 h-5 text-[#159B65] shrink-0" />
                <span>Trainer Verification Pending</span>
              </div>
              <p className="text-xs text-[#159B65] leading-relaxed">
                {statusNotice.message}
              </p>
              <p className="text-[11px] text-[#159B65] mt-2">
                Typical review turnaround is within 24 to 48 business hours. You will receive an email upon status update.
              </p>
            </div>
          )}

          {/* Rejected Status Banner */}
          {statusNotice?.type === 'rejected' && (
            <div className="mb-6 p-5 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2]">
              <div className="flex items-center gap-2.5 text-[#26332D] font-bold text-sm mb-1.5">
                <XCircle className="w-5 h-5 text-[#26332D] shrink-0" />
                <span>Trainer Application Rejected</span>
              </div>
              <p className="text-xs text-[#26332D] leading-relaxed">
                {statusNotice.message}
              </p>
              <Link
                to="/contact"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#26332D] hover:underline mt-2.5"
              >
                <span>Contact System Administration</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="trainer-email" className="block text-xs font-bold text-[#26332D] mb-1.5">
                Trainer Email Address
              </label>
              <input
                id="trainer-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="trainer@example.com"
                className="w-full px-4 py-2.5 rounded-xl border border-[#DDE7E2] text-sm text-[#26332D] placeholder-[#4A5B53] focus:outline-none focus:border-[#159B65] focus:ring-2 focus:ring-[#159B65]/10"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="trainer-password" className="block text-xs font-bold text-[#26332D]">
                  Trainer Password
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
                  id="trainer-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your trainer password"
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
              className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#159B65] hover:bg-[#118052] shadow-sm transition-all duration-200 hover:shadow-md disabled:opacity-50 mt-4"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Verifying Trainer Account...</span>
                </>
              ) : (
                <>
                  <span>Sign In as Trainer</span>
                  <LogIn className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Member & Trainer Registration Links */}
        <div className="mt-8 pt-6 border-t border-[#DDE7E2] text-center space-y-2">
          <p className="text-xs text-[#4A5B53]">
            Want to become an accredited coach?{' '}
            <Link to="/trainer/register" className="font-semibold text-[#159B65] hover:underline inline-flex items-center gap-1">
              <span>Apply as a Trainer</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </p>
          <p className="text-xs text-[#4A5B53]">
            Looking for regular workout access?{' '}
            <Link to="/login" className="font-semibold text-[#159B65] hover:underline inline-flex items-center gap-1">
              <span>Member Sign In</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default TrainerLoginPage;
