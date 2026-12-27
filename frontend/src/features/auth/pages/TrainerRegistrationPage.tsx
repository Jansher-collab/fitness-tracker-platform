import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { authService } from '../../../services/authService';
import { getErrorMessage } from '../../../utils/errorMessage';
import {
  Award,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  Clock,
  FileCheck,
} from 'lucide-react';

interface TrainerRegForm {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  specialty: string;
  yearsExperience: string;
  certifications: string;
  bio: string;
  hourlyRate: string;
  termsConsent: boolean;
  privacyConsent: boolean;
}

export const TrainerRegistrationPage: React.FC = () => {
  const [formData, setFormData] = useState<TrainerRegForm>({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    specialty: '',
    yearsExperience: '2',
    certifications: '',
    bio: '',
    hourlyRate: '',
    termsConsent: false,
    privacyConsent: false,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submittedApplication, setSubmittedApplication] = useState<{
    email: string;
    name: string;
    message: string;
  } | null>(null);

  const validate = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formData.fullName.trim() || formData.fullName.trim().length < 2) {
      errors.fullName = 'Full name must be at least 2 characters.';
    }
    if (!formData.email.trim() || !/^\S+@\S+\.\S+$/.test(formData.email)) {
      errors.email = 'Please provide a valid email address.';
    }
    if (formData.password.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(formData.password)) {
      errors.password = 'Password must include uppercase, lowercase, and numeric digits.';
    }
    if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    if (!formData.specialty.trim() || formData.specialty.trim().length < 2) {
      errors.specialty = 'Coaching specialty or title is required.';
    }
    const years = Number(formData.yearsExperience);
    if (Number.isNaN(years) || years < 0 || years > 60) {
      errors.yearsExperience = 'Years of experience must be between 0 and 60.';
    }
    if (!formData.certifications.trim() || formData.certifications.trim().length < 2) {
      errors.certifications = 'Please list at least one certification or qualification.';
    }
    if (!formData.bio.trim() || formData.bio.trim().length < 20) {
      errors.bio = 'Professional bio must be at least 20 characters.';
    }
    if (!formData.termsConsent) {
      errors.termsConsent = 'You must accept the Trainer Terms of Service.';
    }
    if (!formData.privacyConsent) {
      errors.privacyConsent = 'You must accept the Privacy Policy.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (!validate()) return;

    setLoading(true);
    try {
      const payload = {
        fullName: formData.fullName.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        confirmPassword: formData.confirmPassword,
        specialty: formData.specialty.trim(),
        yearsExperience: Number(formData.yearsExperience) || 0,
        certifications: formData.certifications.trim(),
        bio: formData.bio.trim(),
        ...(formData.hourlyRate.trim() !== '' && !Number.isNaN(Number(formData.hourlyRate)) && Number(formData.hourlyRate) >= 0
          ? { hourlyRate: Number(formData.hourlyRate) }
          : {}),
        termsConsent: true,
        privacyConsent: true,
      };

      const res = await authService.trainerRegister(payload);
      if (res.success) {
        setSubmittedApplication({
          email: payload.email,
          name: payload.fullName,
          message:
            res.message ||
            'Your trainer application has been submitted and is pending administrator accreditation review.',
        });
      } else {
        setErrorMessage(res.message || 'Unable to submit trainer application.');
      }
    } catch (err) {
      setErrorMessage(
        getErrorMessage(
          err,
          'Failed to submit trainer application.',
          'Unable to reach the registration server. Check your connection and try again.'
        )
      );
    } finally {
      setLoading(false);
    }
  };

  if (submittedApplication) {
    return (
      <div className="bg-white rounded-3xl border border-[#DDE7E2] shadow-sm p-8 sm:p-12 max-w-2xl mx-auto text-center">
        <div className="w-14 h-14 rounded-2xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center mx-auto mb-5">
          <Clock className="w-7 h-7" />
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EBF7F1] text-[#159B65] text-xs font-semibold mb-4">
          <FileCheck className="w-3.5 h-3.5" />
          <span>Application Submitted — Pending Accreditation</span>
        </div>
        <h1 className="text-2xl font-extrabold text-[#26332D] tracking-tight">
          Thank you, {submittedApplication.name}
        </h1>
        <p className="text-sm text-[#4A5B53] mt-3 leading-relaxed max-w-lg mx-auto">
          {submittedApplication.message}
        </p>
        <div className="mt-6 p-4 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2] text-left text-xs text-[#4A5B53] space-y-1.5">
          <p>
            <strong className="text-[#26332D]">Applicant Email:</strong> {submittedApplication.email}
          </p>
          <p>
            <strong className="text-[#26332D]">Current Status:</strong> Pending Administrator Review
          </p>
          <p>
            Portal access unlocks immediately once an administrator reviews and approves your coaching credentials.
          </p>
        </div>
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/trainer/login"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#159B65] hover:bg-[#159B65] shadow-sm transition-colors"
          >
            <span>Go to Trainer Sign In</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-xs sm:text-sm font-semibold text-[#26332D] bg-[#F4F8F6] border border-[#DDE7E2] hover:bg-[#EBF7F1] transition-colors"
          >
            <span>Return Home</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl border border-[#DDE7E2] shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[600px]">
      {/* Left Panel */}
      <div className="lg:col-span-5 bg-[#F4F8F6] border-b lg:border-b-0 lg:border-r border-[#DDE7E2] p-8 sm:p-10 flex flex-col justify-between">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EBF7F1] text-[#159B65] text-xs font-semibold mb-6">
            <Award className="w-3.5 h-3.5" />
            <span>Trainer Accreditation Application</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] tracking-tight leading-snug">
            Apply to Coach on Our Platform
          </h2>
          <p className="text-sm text-[#4A5B53] mt-3 leading-relaxed">
            Submit your certifications and coaching specialty for administrator verification. Once approved, you can manage client rosters, prescribe training and meal plans, and host consultations.
          </p>

          <div className="mt-8 space-y-3.5">
            <div className="flex items-start gap-3 p-3.5 bg-white rounded-xl border border-[#DDE7E2]">
              <div className="w-8 h-8 rounded-lg bg-[#EBF7F1] text-[#159B65] flex items-center justify-center shrink-0 mt-0.5">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="text-xs">
                <span className="font-bold text-[#26332D] block">Credential Verification</span>
                <span className="text-[#4A5B53]">Every trainer profile is reviewed by our administration team prior to listing.</span>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5 bg-white rounded-xl border border-[#DDE7E2]">
              <div className="w-8 h-8 rounded-lg bg-[#EBF7F1] text-[#159B65] flex items-center justify-center shrink-0 mt-0.5">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div className="text-xs">
                <span className="font-bold text-[#26332D] block">Dedicated Coaching Workspace</span>
                <span className="text-[#4A5B53]">Track athlete progress, appointments, payouts, and direct messages in one hub.</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-[#DDE7E2]">
          <p className="text-xs text-[#4A5B53]">
            Already registered as a trainer?{' '}
            <Link to="/trainer/login" className="text-[#159B65] font-semibold hover:underline">
              Sign In to Trainer Portal
            </Link>
          </p>
        </div>
      </div>

      {/* Right Panel: Application Form */}
      <div className="lg:col-span-7 p-6 sm:p-10">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-[#26332D] tracking-tight">
            Trainer Registration
          </h1>
          <p className="text-xs sm:text-sm text-[#4A5B53] mt-1">
            Complete your coaching application details below. Accounts remain pending until approved.
          </p>
        </div>

        {errorMessage && (
          <div className="mb-6 p-4 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div className="text-xs text-red-600 leading-relaxed font-medium">{errorMessage}</div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="trainer-reg-name" className="block text-xs font-bold text-[#26332D] mb-1">
                Full Name *
              </label>
              <input
                id="trainer-reg-name"
                type="text"
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                placeholder="Coach Jordan Lee"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] text-sm text-[#26332D] focus:outline-none focus:border-[#159B65]"
              />
              {fieldErrors.fullName && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.fullName}</p>
              )}
            </div>

            <div>
              <label htmlFor="trainer-reg-email" className="block text-xs font-bold text-[#26332D] mb-1">
                Professional Email *
              </label>
              <input
                id="trainer-reg-email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="coach@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] text-sm text-[#26332D] focus:outline-none focus:border-[#159B65]"
              />
              {fieldErrors.email && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.email}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="trainer-reg-password" className="block text-xs font-bold text-[#26332D] mb-1">
                Password *
              </label>
              <div className="relative">
                <input
                  id="trainer-reg-password"
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="Min 8 chars (A-z, 0-9)"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-[#DDE7E2] text-sm text-[#26332D] focus:outline-none focus:border-[#159B65]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-[#4A5B53]"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.password}</p>
              )}
            </div>

            <div>
              <label htmlFor="trainer-reg-confirm" className="block text-xs font-bold text-[#26332D] mb-1">
                Confirm Password *
              </label>
              <div className="relative">
                <input
                  id="trainer-reg-confirm"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  placeholder="Re-enter password"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-[#DDE7E2] text-sm text-[#26332D] focus:outline-none focus:border-[#159B65]"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-3 text-[#4A5B53]"
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.confirmPassword}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="trainer-reg-specialty" className="block text-xs font-bold text-[#26332D] mb-1">
                Primary Specialty / Coaching Title *
              </label>
              <input
                id="trainer-reg-specialty"
                type="text"
                value={formData.specialty}
                onChange={(e) => setFormData({ ...formData, specialty: e.target.value })}
                placeholder="Strength & Conditioning Specialist"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] text-sm text-[#26332D] focus:outline-none focus:border-[#159B65]"
              />
              {fieldErrors.specialty && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.specialty}</p>
              )}
            </div>

            <div>
              <label htmlFor="trainer-reg-years" className="block text-xs font-bold text-[#26332D] mb-1">
                Years Experience *
              </label>
              <input
                id="trainer-reg-years"
                type="number"
                min={0}
                max={60}
                value={formData.yearsExperience}
                onChange={(e) => setFormData({ ...formData, yearsExperience: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] text-sm text-[#26332D] focus:outline-none focus:border-[#159B65]"
              />
              {fieldErrors.yearsExperience && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.yearsExperience}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="trainer-reg-certs" className="block text-xs font-bold text-[#26332D] mb-1">
                Certifications & Credentials *
              </label>
              <input
                id="trainer-reg-certs"
                type="text"
                value={formData.certifications}
                onChange={(e) => setFormData({ ...formData, certifications: e.target.value })}
                placeholder="NASM-CPT, CSCS, Precision Nutrition L1"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] text-sm text-[#26332D] focus:outline-none focus:border-[#159B65]"
              />
              {fieldErrors.certifications && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.certifications}</p>
              )}
            </div>

            <div>
              <label htmlFor="trainer-reg-rate" className="block text-xs font-bold text-[#26332D] mb-1">
                Hourly Rate (USD)
              </label>
              <input
                id="trainer-reg-rate"
                type="number"
                min={0}
                value={formData.hourlyRate}
                onChange={(e) => setFormData({ ...formData, hourlyRate: e.target.value })}
                placeholder="75"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] text-sm text-[#26332D] focus:outline-none focus:border-[#159B65]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="trainer-reg-bio" className="block text-xs font-bold text-[#26332D] mb-1">
              Professional Bio & Coaching Philosophy *
            </label>
            <textarea
              id="trainer-reg-bio"
              rows={3}
              value={formData.bio}
              onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
              placeholder="Describe your coaching background, client focus areas, and training methodology (minimum 20 characters)..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] text-sm text-[#26332D] focus:outline-none focus:border-[#159B65]"
            />
            {fieldErrors.bio && (
              <p className="text-xs text-red-600 mt-1">{fieldErrors.bio}</p>
            )}
          </div>

          <div className="space-y-2 pt-1">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.termsConsent}
                onChange={(e) => setFormData({ ...formData, termsConsent: e.target.checked })}
                className="mt-0.5 w-4 h-4 rounded border-[#DDE7E2] text-[#159B65] focus:ring-[#159B65]"
              />
              <span className="text-xs text-[#4A5B53]">
                I agree to the <strong className="text-[#26332D]">Trainer Terms & Accreditation Standards</strong>.
              </span>
            </label>
            {fieldErrors.termsConsent && (
              <p className="text-xs text-red-600">{fieldErrors.termsConsent}</p>
            )}

            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.privacyConsent}
                onChange={(e) => setFormData({ ...formData, privacyConsent: e.target.checked })}
                className="mt-0.5 w-4 h-4 rounded border-[#DDE7E2] text-[#159B65] focus:ring-[#159B65]"
              />
              <span className="text-xs text-[#4A5B53]">
                I accept the <strong className="text-[#26332D]">Privacy Policy</strong> for credential review.
              </span>
            </label>
            {fieldErrors.privacyConsent && (
              <p className="text-xs text-red-600">{fieldErrors.privacyConsent}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#159B65] hover:bg-[#159B65] shadow-sm transition-all disabled:opacity-50"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Submitting Application...</span>
              </>
            ) : (
              <>
                <span>Submit Trainer Application</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-[#DDE7E2] text-center">
          <p className="text-xs text-[#4A5B53]">
            Looking to join as an athlete member?{' '}
            <Link to="/register" className="font-semibold text-[#159B65] hover:underline">
              Register Member Account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default TrainerRegistrationPage;
