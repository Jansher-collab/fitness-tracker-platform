import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authService } from '../../../services/authService';
import { useAuthStore } from '../../../store/authStore';
import { getErrorMessage } from '../../../utils/errorMessage';
import {
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Dumbbell,
  Shield,
  Award,
} from 'lucide-react';

type StepNumber = 1 | 2 | 3;

interface RegistrationForm {
  // Step 1: Account
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  // Step 2: Metrics
  gender: 'male' | 'female' | 'other' | 'prefer_not_to_say';
  dateOfBirth: string;
  height: string;
  weight: string;
  // Step 3: Goals
  fitnessLevel: 'beginner' | 'intermediate' | 'advanced' | 'athlete';
  fitnessGoals: string[];
  termsConsent: boolean;
  privacyConsent: boolean;
}

const GOAL_OPTIONS = [
  { id: 'weight_loss', label: 'Weight & Fat Loss', desc: 'Sustainable caloric deficit and metabolic burn' },
  { id: 'muscle_building', label: 'Muscle Hypertrophy', desc: 'Targeted resistance and progressive overload' },
  { id: 'endurance', label: 'Cardio & Stamina', desc: 'Aerobic capacity and functional endurance' },
  { id: 'flexibility', label: 'Mobility & Posture', desc: 'Joint mobility, core stability, and recovery' },
  { id: 'general_health', label: 'Overall Longevity', desc: 'Vitality, consistent habit building, and wellness' },
  { id: 'athletic_power', label: 'Athletic Conditioning', desc: 'Speed, explosive power, and peak performance' },
];

export const UserRegistrationPage: React.FC = () => {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();

  const [step, setStep] = useState<StepNumber>(1);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [registrationComplete, setRegistrationComplete] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [resendLoading, setResendLoading] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);

  const [formData, setFormData] = useState<RegistrationForm>({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    gender: 'prefer_not_to_say',
    dateOfBirth: '',
    height: '175',
    weight: '70',
    fitnessLevel: 'beginner',
    fitnessGoals: ['general_health'],
    termsConsent: false,
    privacyConsent: false,
  });

  // Password strength calculation
  const getPasswordStrength = (pass: string) => {
    let score = 0;
    if (pass.length >= 8) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[a-z]/.test(pass)) score++;
    if (/\d/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;
    return score;
  };

  const passwordScore = getPasswordStrength(formData.password);

  const toggleGoal = (goalId: string) => {
    setFormData((prev) => {
      const exists = prev.fitnessGoals.includes(goalId);
      const updated = exists
        ? prev.fitnessGoals.filter((g) => g !== goalId)
        : [...prev.fitnessGoals, goalId];
      return { ...prev, fitnessGoals: updated.length ? updated : [goalId] };
    });
  };

  // Step Validations
  const validateStep1 = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formData.fullName.trim() || formData.fullName.trim().length < 2) {
      errors.fullName = 'Full name must be at least 2 characters.';
    }
    if (!formData.email.trim() || !/^\S+@\S+\.\S+$/.test(formData.email)) {
      errors.email = 'Please provide a valid email address.';
    }
    if (formData.password.length < 8) {
      errors.password = 'Password must be at least 8 characters long.';
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(formData.password)) {
      errors.password = 'Password must include uppercase, lowercase, and numeric digits.';
    }
    if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateStep2 = (): boolean => {
    const errors: Record<string, string> = {};
    const h = parseFloat(formData.height);
    const w = parseFloat(formData.weight);
    if (!h || h < 80 || h > 250) {
      errors.height = 'Please enter a valid height between 80 and 250 cm.';
    }
    if (!w || w < 30 || w > 300) {
      errors.weight = 'Please enter a valid weight between 30 and 300 kg.';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateStep3 = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formData.fitnessGoals.length) {
      errors.fitnessGoals = 'Please choose at least one primary fitness goal.';
    }
    if (!formData.termsConsent) {
      errors.termsConsent = 'You must accept the terms of service to continue.';
    }
    if (!formData.privacyConsent) {
      errors.privacyConsent = 'You must accept the privacy policy to continue.';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNext = () => {
    setErrorMessage(null);
    if (step === 1 && validateStep1()) {
      setStep(2);
    } else if (step === 2 && validateStep2()) {
      setStep(3);
    }
  };

  const handleBack = () => {
    setErrorMessage(null);
    if (step === 2) setStep(1);
    if (step === 3) setStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!validateStep3()) return;

    setLoading(true);
    try {
      const payload = {
        fullName: formData.fullName.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        confirmPassword: formData.confirmPassword,
        gender: formData.gender,
        dateOfBirth: formData.dateOfBirth || undefined,
        height: parseFloat(formData.height),
        weight: parseFloat(formData.weight),
        fitnessLevel: formData.fitnessLevel,
        fitnessGoals: formData.fitnessGoals,
        termsConsent: formData.termsConsent,
        privacyConsent: formData.privacyConsent,
      };

      const res = await authService.register(payload);
      if (res.success && res.data) {
        const tokens = res.data.tokens;
        if (tokens?.accessToken && res.data.user) {
          // Backwards-compatible path for APIs that still auto-authenticate.
          setAuth(res.data.user, tokens);
          navigate('/user/dashboard');
        } else {
          setRegisteredEmail(payload.email);
          setRegistrationComplete(true);
        }
      } else {
        setErrorMessage(res.message || 'Registration could not be completed.');
      }
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Account registration failed.'));
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!registeredEmail) return;
    setResendLoading(true);
    setResendMessage(null);
    try {
      const res = await authService.resendVerification(registeredEmail);
      setResendMessage(res.message || 'If the account exists, a new verification email has been sent.');
    } catch (err) {
      setResendMessage(getErrorMessage(err, 'Could not resend the verification email. Please try again later.'));
    } finally {
      setResendLoading(false);
    }
  };

  if (registrationComplete) {
    return (
      <div className="bg-white rounded-3xl border border-[#DDE7E2] shadow-sm overflow-hidden min-h-[560px] flex items-center justify-center p-6 sm:p-10">
        <div className="max-w-lg w-full text-center">
          <div className="w-16 h-16 rounded-2xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#26332D] tracking-tight">
            Check Your Email to Verify Your Account
          </h1>
          <p className="text-sm text-[#4A5B53] mt-3 leading-relaxed">
            We created your account for <strong className="text-[#26332D]">{registeredEmail}</strong>. A
            verification link has been sent to your inbox. You must verify your email before you can sign in
            and access your dashboard.
          </p>
          <p className="text-xs text-[#4A5B53] mt-3">
            If you do not receive the email, check your spam folder or request a new link below.
          </p>

          {resendMessage && (
            <div className="mt-5 p-3 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] text-xs text-[#26332D]">
              {resendMessage}
            </div>
          )}

          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => void handleResendVerification()}
              disabled={resendLoading}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-[#26332D] bg-[#F4F8F6] border border-[#DDE7E2] hover:bg-[#EBF7F1] transition-colors disabled:opacity-50"
            >
              {resendLoading ? 'Sending...' : 'Resend Verification Email'}
            </button>
            <Link
              to="/login"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-[#159B65] hover:bg-[#159B65] transition-colors"
            >
              Proceed to Sign In
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl border border-[#DDE7E2] shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[640px]">
      {/* Left Column: Visual Storytelling & Editorial Brand Banner */}
      <div className="lg:col-span-5 bg-[#F4F8F6] border-b lg:border-b-0 lg:border-r border-[#DDE7E2] p-8 sm:p-10 flex flex-col justify-between">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EBF7F1] text-[#159B65] text-xs font-semibold mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Phase 1 • User Onboarding</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] tracking-tight leading-snug">
            Design your intelligent wellness journey.
          </h2>

          <p className="text-sm text-[#4A5B53] mt-3 leading-relaxed">
            Join thousands achieving measurable results through structured physical tracking, evidence-based nutrition metrics, and verified expert trainers.
          </p>

          {/* Highlights */}
          <div className="mt-8 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-white border border-[#DDE7E2] text-[#159B65] flex items-center justify-center shrink-0">
                <Dumbbell className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-[#26332D]">Personalized Protocols</h4>
                <p className="text-xs text-[#4A5B53] mt-0.5">Customized training routines calibrated to your biometrics.</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-white border border-[#DDE7E2] text-[#159B65] flex items-center justify-center shrink-0">
                <Award className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-[#26332D]">Certified Trainer Support</h4>
                <p className="text-xs text-[#4A5B53] mt-0.5">Accredited coach consultation and diet planning.</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-white border border-[#DDE7E2] text-[#159B65] flex items-center justify-center shrink-0">
                <Shield className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-[#26332D]">Protected Health Privacy</h4>
                <p className="text-xs text-[#4A5B53] mt-0.5">End-to-end encrypted profile data and strict zero-leakage security.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Member Testimonial Card */}
        <div className="mt-8 pt-6 border-t border-[#DDE7E2]">
          <p className="text-xs italic text-[#4A5B53] leading-relaxed">
            "The multi-metric tracking and disciplined trainer feedback gave me exact guidance without unnecessary distractions."
          </p>
          <div className="flex items-center gap-2 mt-3">
            <div className="w-6 h-6 rounded-full bg-[#159B65] text-white text-[10px] font-bold flex items-center justify-center">
              E
            </div>
            <span className="text-xs font-semibold text-[#26332D]">Elena Vance, Marathon Runner</span>
          </div>
        </div>
      </div>

      {/* Right Column: Multi-Step Interactive Registration Form */}
      <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between">
        <div>
          {/* Header & Step Tracker */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#159B65]">
                Step {step} of 3
              </span>
              <span className="text-xs text-[#4A5B53]">
                {step === 1 && 'Account Credentials'}
                {step === 2 && 'Biometrics & Body Metrics'}
                {step === 3 && 'Fitness Goals & Consent'}
              </span>
            </div>

            {/* Step Progress Bar */}
            <div className="w-full bg-[#F4F8F6] h-2 rounded-full overflow-hidden border border-[#DDE7E2]">
              <div
                className="bg-[#159B65] h-full transition-all duration-300"
                style={{ width: `${(step / 3) * 100}%` }}
              />
            </div>
          </div>

          {/* Error Notice */}
          {errorMessage && (
            <div className="mb-6 p-4 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-[#26332D] shrink-0 mt-0.5" />
              <div className="text-xs text-[#26332D] leading-relaxed font-medium">
                {errorMessage}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* STEP 1: Account Essentials */}
            {step === 1 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1.5">
                    Full Name <span className="text-[#26332D]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    placeholder="e.g. Sarah Jenkins"
                    className="w-full px-4 py-2.5 rounded-xl border border-[#DDE7E2] text-sm text-[#26332D] placeholder-[#4A5B53] focus:outline-none focus:border-[#159B65] focus:ring-2 focus:ring-[#159B65]/10"
                  />
                  {formErrors.fullName && (
                    <p className="text-xs text-[#26332D] mt-1">{formErrors.fullName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1.5">
                    Email Address <span className="text-[#26332D]">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="sarah@example.com"
                    className="w-full px-4 py-2.5 rounded-xl border border-[#DDE7E2] text-sm text-[#26332D] placeholder-[#4A5B53] focus:outline-none focus:border-[#159B65] focus:ring-2 focus:ring-[#159B65]/10"
                  />
                  {formErrors.email && (
                    <p className="text-xs text-[#26332D] mt-1">{formErrors.email}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1.5">
                    Create Password <span className="text-[#26332D]">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      placeholder="Minimum 8 characters"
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
                  {/* Password Strength Meter */}
                  {formData.password && (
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
                          ? 'Weak (Needs upper, lower, and numbers)'
                          : passwordScore <= 4
                          ? 'Moderate'
                          : 'Strong'}
                      </p>
                    </div>
                  )}
                  {formErrors.password && (
                    <p className="text-xs text-[#26332D] mt-1">{formErrors.password}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1.5">
                    Confirm Password <span className="text-[#26332D]">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      value={formData.confirmPassword}
                      onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                      placeholder="Re-enter your chosen password"
                      className="w-full px-4 py-2.5 pr-11 rounded-xl border border-[#DDE7E2] text-sm text-[#26332D] placeholder-[#4A5B53] focus:outline-none focus:border-[#159B65] focus:ring-2 focus:ring-[#159B65]/10"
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
                  {formErrors.confirmPassword && (
                    <p className="text-xs text-[#26332D] mt-1">{formErrors.confirmPassword}</p>
                  )}
                </div>
              </div>
            )}

            {/* STEP 2: Biometrics & Body Metrics */}
            {step === 2 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1.5">
                    Biological Gender
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { id: 'female', label: 'Female' },
                      { id: 'male', label: 'Male' },
                      { id: 'other', label: 'Other' },
                      { id: 'prefer_not_to_say', label: 'Undisclosed' },
                    ].map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setFormData({ ...formData, gender: g.id as RegistrationForm['gender'] })}
                        className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-all text-center ${
                          formData.gender === g.id
                            ? 'bg-[#159B65] text-white border-[#159B65]'
                            : 'bg-white text-[#4A5B53] border-[#DDE7E2] hover:bg-[#F4F8F6]'
                        }`}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1.5">
                    Date of Birth
                  </label>
                  <input
                    type="date"
                    value={formData.dateOfBirth}
                    onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#DDE7E2] text-sm text-[#26332D] focus:outline-none focus:border-[#159B65]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#26332D] mb-1.5">
                      Height (cm) <span className="text-[#26332D]">*</span>
                    </label>
                    <input
                      type="number"
                      min="80"
                      max="250"
                      required
                      value={formData.height}
                      onChange={(e) => setFormData({ ...formData, height: e.target.value })}
                      placeholder="e.g. 175"
                      className="w-full px-4 py-2.5 rounded-xl border border-[#DDE7E2] text-sm text-[#26332D] focus:outline-none focus:border-[#159B65]"
                    />
                    {formErrors.height && (
                      <p className="text-xs text-[#26332D] mt-1">{formErrors.height}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#26332D] mb-1.5">
                      Weight (kg) <span className="text-[#26332D]">*</span>
                    </label>
                    <input
                      type="number"
                      min="30"
                      max="300"
                      step="0.5"
                      required
                      value={formData.weight}
                      onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                      placeholder="e.g. 70"
                      className="w-full px-4 py-2.5 rounded-xl border border-[#DDE7E2] text-sm text-[#26332D] focus:outline-none focus:border-[#159B65]"
                    />
                    {formErrors.weight && (
                      <p className="text-xs text-[#26332D] mt-1">{formErrors.weight}</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: Fitness Goals & Consent */}
            {step === 3 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1.5">
                    Your Current Fitness Experience Level
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(['beginner', 'intermediate', 'advanced', 'athlete'] as const).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setFormData({ ...formData, fitnessLevel: lvl })}
                        className={`py-2 px-3 rounded-xl text-xs font-semibold capitalize border transition-all text-center ${
                          formData.fitnessLevel === lvl
                            ? 'bg-[#159B65] text-white border-[#159B65]'
                            : 'bg-white text-[#4A5B53] border-[#DDE7E2] hover:bg-[#F4F8F6]'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#26332D] mb-1.5">
                    Primary Fitness Objectives (Select one or more)
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {GOAL_OPTIONS.map((goal) => {
                      const selected = formData.fitnessGoals.includes(goal.id);

                      return (
                        <div
                          key={goal.id}
                          onClick={() => toggleGoal(goal.id)}
                          className={`p-3 rounded-xl border cursor-pointer transition-all ${
                            selected
                              ? 'bg-[#EBF7F1] border-[#159B65]'
                              : 'bg-white border-[#DDE7E2] hover:bg-[#F4F8F6]'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[#26332D]">{goal.label}</span>
                            {selected && <CheckCircle2 className="w-4 h-4 text-[#159B65]" />}
                          </div>
                          <p className="text-[11px] text-[#4A5B53] mt-0.5">{goal.desc}</p>
                        </div>
                      );
                    })}
                  </div>
                  {formErrors.fitnessGoals && (
                    <p className="text-xs text-[#26332D] mt-1">{formErrors.fitnessGoals}</p>
                  )}
                </div>

                {/* Consents */}
                <div className="pt-2 border-t border-[#DDE7E2] space-y-2">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.termsConsent}
                      onChange={(e) => setFormData({ ...formData, termsConsent: e.target.checked })}
                      className="mt-0.5 w-4 h-4 rounded border-[#DDE7E2] text-[#159B65] focus:ring-[#159B65]"
                    />
                    <span className="text-xs text-[#4A5B53] leading-relaxed">
                      I agree to the <strong className="text-[#26332D]">Terms and Conditions</strong> and platform guidelines.
                    </span>
                  </label>
                  {formErrors.termsConsent && (
                    <p className="text-xs text-[#26332D]">{formErrors.termsConsent}</p>
                  )}

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.privacyConsent}
                      onChange={(e) => setFormData({ ...formData, privacyConsent: e.target.checked })}
                      className="mt-0.5 w-4 h-4 rounded border-[#DDE7E2] text-[#159B65] focus:ring-[#159B65]"
                    />
                    <span className="text-xs text-[#4A5B53] leading-relaxed">
                      I accept the <strong className="text-[#26332D]">Privacy Policy</strong> regarding health metrics data handling.
                    </span>
                  </label>
                  {formErrors.privacyConsent && (
                    <p className="text-xs text-[#26332D]">{formErrors.privacyConsent}</p>
                  )}
                </div>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="mt-8 flex items-center justify-between gap-3 pt-4 border-t border-[#DDE7E2]">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={handleBack}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#4A5B53] hover:text-[#26332D] hover:bg-[#F4F8F6] transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>
              ) : (
                <div />
              )}

              {step < 3 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl text-xs font-semibold text-white bg-[#159B65] hover:bg-[#159B65] shadow-sm transition-all"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-7 py-2.5 rounded-xl text-xs font-semibold text-white bg-[#159B65] hover:bg-[#159B65] shadow-sm transition-all disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Creating Account...</span>
                    </>
                  ) : (
                    <>
                      <span>Complete Registration</span>
                      <CheckCircle2 className="w-4 h-4" />
                    </>
                  )}
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Bottom Login & Trainer Application Links */}
        <div className="mt-6 pt-4 text-center border-t border-[#DDE7E2] space-y-1.5">
          <p className="text-xs text-[#4A5B53]">
            Already have an active account?{' '}
            <Link to="/login" className="font-semibold text-[#159B65] hover:underline">
              Sign In here
            </Link>
          </p>
          <p className="text-xs text-[#4A5B53]">
            Are you a certified fitness coach?{' '}
            <Link to="/trainer/register" className="font-semibold text-[#159B65] hover:underline">
              Apply for Trainer Accreditation
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default UserRegistrationPage;
