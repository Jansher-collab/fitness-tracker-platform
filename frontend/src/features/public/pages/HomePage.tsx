import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Dumbbell,
  Apple,
  TrendingUp,
  HeartPulse,
  Users,
  UserCheck,
  ShieldCheck,
  Sparkles,
  Flame,
  Award,
  Layers,
  Compass,
  UserCog,
  CreditCard,
} from 'lucide-react';
import { useSiteSettings } from '../../../services/settingsService';
import { usePublishedTestimonials } from '../../../services/publicContentService';
import ResilientImage from '../../../components/common/ResilientImage';

export const HomePage: React.FC = () => {
  const { settings } = useSiteSettings();
  const { testimonials, loading: testimonialsLoading, error: testimonialsError } = usePublishedTestimonials();
  const workflowSteps = [
    {
      step: '01',
      phase: 'Phase 1 • Intake & Baseline',
      title: 'Define Your Physical Profile',
      description: 'Input biometric markers, activity levels, and personal health goals. Our rule-based engine calculates baseline caloric and expenditure requirements without guesswork.',
      tag: 'Deterministic Math',
      image: 'https://images.unsplash.com/photo-1576678927484-cc907957088c?auto=format&fit=crop&w=600&q=80',
    },
    {
      step: '02',
      phase: 'Phase 2 • Routine Architecture',
      title: 'Adopt Tailored Routines',
      description: 'Select verified workout splits and nutritional targets designed for strength, endurance, or recomposition, or follow a trainer-assigned plan.',
      tag: 'Periodization Splits',
      image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=600&q=80',
    },
    {
      step: '03',
      phase: 'Phase 3 • Active Execution',
      title: 'Log Daily Movement & Fuel',
      description: 'Record exercises with live timers, track hydration and sleep, and log meals with precise macronutrient breakdowns and immediate feedback.',
      tag: 'Live Telemetry',
      image: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=600&q=80',
    },
    {
      step: '04',
      phase: 'Phase 4 • Systematic Review',
      title: 'Analyze & Refine Progress',
      description: 'Review weekly trendlines, celebrate milestone badges, and export comprehensive PDF health digests for self-review or trainer consultations.',
      tag: 'Accredited Review',
      image: 'https://images.unsplash.com/photo-1594381898411-846e7d193883?auto=format&fit=crop&w=600&q=80',
    }
  ];

  const benefits = [
    {
      title: '100% Deterministic Science',
      description: 'Zero generative AI guesswork. All caloric calculations, heart-rate zones, and volume loads use proven scientific formulas such as Mifflin-St Jeor and progressive overload principles.'
    },
    {
      title: 'Unified Holistic Dashboard',
      description: 'Eliminate fragmented apps. Your workouts, meal plans, water intake, sleep quality, and body metrics reside in one integrated, responsive workspace.'
    },
    {
      title: 'Certified Trainer Connection',
      description: 'Access authenticated, certified trainers with verified credentials. Receive customized training plans and real-time guidance directly within the platform.'
    },
    {
      title: 'Privacy & Data Portability',
      description: 'Your physical health metrics belong to you. Export comprehensive PDF reports and CSV logs anytime without proprietary platform lock-in.'
    }
  ];

  const stats = [
    { value: '23', label: 'Feature Disciplines', detail: 'Covering training, diet, recovery & community' },
    { value: '100%', label: 'Rule-Based Calculations', detail: 'Zero hallucinated AI formulas or paid APIs' },
    { value: '3', label: 'Dedicated Portals', detail: 'Tailored for Users, Trainers, and Administration' },
    { value: '4', label: 'Membership Tiers', detail: 'Flexible progression from Free to Pro Coaching' }
  ];

  return (
    <div className="w-full bg-white text-[#26332D]">
      {/* 1. HERO SECTION */}
      <section className="relative pt-8 pb-14 sm:pt-10 sm:pb-16 lg:pt-14 lg:pb-20 bg-white overflow-hidden border-b border-[#DDE7E2]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            
            {/* Left Column: Headline, Description & CTAs */}
            <div className="lg:col-span-7 space-y-6 sm:space-y-7">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EBF7F1] border border-[#DDE7E2] text-xs font-semibold text-[#159B65] tracking-wide shadow-xs">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{settings.tagline || 'Next-Generation Wellness & Fitness Management'}</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-[#26332D] tracking-tight leading-[1.12] whitespace-pre-line">
                {settings.heroHeadline || 'Elevate Movement, Harmonize Nutrition, Master Your Vitality.'}
              </h1>

              <p className="text-base sm:text-lg lg:text-xl text-[#4A5B53] leading-relaxed max-w-2xl font-normal">
                {settings.heroSubheadline || 'A clean, science-grounded platform engineered to track strength routines, calculate precise nutrition, monitor circadian recovery, and connect with certified trainers.'}
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2">
                <Link
                  to="/register"
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl text-base font-semibold text-white bg-[#159B65] hover:bg-[#159B65] shadow-sm hover:shadow-md transition-all duration-200"
                >
                  <span>{settings.primaryCtaText || 'Begin Free Journey'}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/features"
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl text-base font-semibold text-[#26332D] bg-[#F4F8F6] hover:bg-[#EBF7F1] border border-[#DDE7E2] transition-colors"
                >
                  <span>Explore Features</span>
                </Link>
              </div>

              {/* Supporting Highlights */}
              <div className="pt-6 border-t border-[#DDE7E2] grid grid-cols-3 gap-4">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#26332D]">
                    <CheckCircle2 className="w-4 h-4 text-[#159B65]" />
                    <span>Rule-Based</span>
                  </div>
                  <p className="text-xs text-[#4A5B53] mt-0.5">Mifflin-St Jeor math</p>
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#26332D]">
                    <ShieldCheck className="w-4 h-4 text-[#159B65]" />
                    <span>3 Portals</span>
                  </div>
                  <p className="text-xs text-[#4A5B53] mt-0.5">User, Trainer, Admin</p>
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#26332D]">
                    <Award className="w-4 h-4 text-[#159B65]" />
                    <span>Certified</span>
                  </div>
                  <p className="text-xs text-[#4A5B53] mt-0.5">Verified trainer roster</p>
                </div>
              </div>
            </div>

            {/* Right Column: Hero Visual Composition (Deterministic Formulas text removed) */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md lg:max-w-none">
                {/* Visual Image Card with Custom Borders */}
                <div className="relative rounded-3xl overflow-hidden shadow-xl border-8 border-white bg-[#F4F8F6]">
                  <ResilientImage
                    src="https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=1000&q=80"
                    alt="Active athlete engaged in strength training"
                    loading="eager"
                    className="w-full h-[430px] sm:h-[470px] object-cover object-center"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#26332D]/50 via-transparent to-transparent" />
                  
                  {/* Floating Metric Badge 1 */}
                  <div className="absolute bottom-6 left-6 right-6 p-4 rounded-2xl bg-white/95 backdrop-blur-md border border-[#DDE7E2] shadow-lg">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#EBF7F1] flex items-center justify-center text-[#159B65]">
                          <Flame className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-[#4A5B53]">Daily Calorie Burn Target</p>
                          <p className="text-base font-bold text-[#26332D]">2,480 kcal • 100% On Track</p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#EBF7F1] text-[#159B65]">
                        Optimal
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 2. ARCHITECTURAL VISION (REDESIGNED SOPHISTICATED PRESENTATION) */}
      <section className="py-16 sm:py-20 lg:py-24 bg-[#F4F8F6] border-y border-[#DDE7E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-2">
            <span className="text-xs uppercase tracking-widest font-bold text-[#159B65] flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" />
              <span>Architectural Vision</span>
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#26332D] tracking-tight">
              A Unified Ecosystem for Disciplined, Sustainable Health.
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Redesigned Large Content Card with the Three Highlights */}
            <div className="lg:col-span-7 bg-white p-7 sm:p-10 rounded-3xl border border-[#DDE7E2] shadow-xs flex flex-col justify-between space-y-8">
              <div className="space-y-4">
                <p className="text-base sm:text-lg text-[#4A5B53] leading-relaxed">
                  Traditional fitness apps often force users to juggle three separate tools: one for lifting logs, another for barcode food scanning, and third-party chat tools for personal trainers. Most rely on unreliable predictive AI models that invent arbitrary caloric targets.
                </p>
                <p className="text-base sm:text-lg text-[#4A5B53] leading-relaxed">
                  Our platform delivers a coherent, rule-based approach. We combine comprehensive workout tracking, transparent macronutrient calculation, recovery sleep monitoring, and accredited trainer collaboration under a single, highly performant MERN architecture.
                </p>
              </div>

              {/* Three Structured Highlights in Modern Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#DDE7E2]">
                <div className="p-4 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2] space-y-2 hover:border-[#159B65]/40 transition-colors">
                  <div className="w-8 h-8 rounded-lg bg-[#EBF7F1] flex items-center justify-center text-[#159B65]">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-[#26332D]">Certified Trainer Accreditation</h3>
                    <p className="text-[11px] text-[#4A5B53] mt-1">Administrator-vetted credentials & license verification.</p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2] space-y-2 hover:border-[#159B65]/40 transition-colors">
                  <div className="w-8 h-8 rounded-lg bg-[#EBF7F1] flex items-center justify-center text-[#159B65]">
                    <UserCog className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-[#26332D]">Single System Administrator</h3>
                    <p className="text-[11px] text-[#4A5B53] mt-1">Centralized curation of verified foods & trainer rosters.</p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2] space-y-2 hover:border-[#159B65]/40 transition-colors">
                  <div className="w-8 h-8 rounded-lg bg-[#EBF7F1] flex items-center justify-center text-[#159B65]">
                    <CreditCard className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-[#26332D]">Membership Billing Ledger</h3>
                    <p className="text-[11px] text-[#4A5B53] mt-1">Plan changes create persisted subscriptions and payment records.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Supporting Architectural Pillars */}
            <div className="lg:col-span-5 space-y-4 flex flex-col justify-between">
              <div className="bg-white p-6 sm:p-7 rounded-3xl border border-[#DDE7E2] shadow-xs flex-1 flex flex-col justify-between hover:border-[#159B65]/40 transition-colors">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#159B65] uppercase tracking-wider px-2 py-0.5 rounded bg-[#EBF7F1]">
                      Pillar I
                    </span>
                    <span className="w-2 h-2 rounded-full bg-[#159B65]" />
                  </div>
                  <h3 className="text-lg font-bold text-[#26332D] mt-2">Holistic Data Interoperability</h3>
                  <p className="text-xs sm:text-sm text-[#4A5B53] mt-2 leading-relaxed">
                    Workout strain directly informs your daily hydration and calorie recovery targets, creating a unified feedback loop.
                  </p>
                </div>
              </div>

              <div className="bg-white p-6 sm:p-7 rounded-3xl border border-[#DDE7E2] shadow-xs flex-1 flex flex-col justify-between hover:border-[#159B65]/40 transition-colors">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#159B65] uppercase tracking-wider px-2 py-0.5 rounded bg-[#EBF7F1]">
                      Pillar II
                    </span>
                    <span className="w-2 h-2 rounded-full bg-[#159B65]" />
                  </div>
                  <h3 className="text-lg font-bold text-[#26332D] mt-2">Trainer Accountability Hub</h3>
                  <p className="text-xs sm:text-sm text-[#4A5B53] mt-2 leading-relaxed">
                    Trainers design custom exercise and meal blueprints, inspect client logs with consent, and hold structured consultations.
                  </p>
                </div>
              </div>

              <div className="bg-white p-6 sm:p-7 rounded-3xl border border-[#DDE7E2] shadow-xs flex-1 flex flex-col justify-between hover:border-[#159B65]/40 transition-colors">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#159B65] uppercase tracking-wider px-2 py-0.5 rounded bg-[#EBF7F1]">
                      Pillar III
                    </span>
                    <span className="w-2 h-2 rounded-full bg-[#159B65]" />
                  </div>
                  <h3 className="text-lg font-bold text-[#26332D] mt-2">Verified Community Energy</h3>
                  <p className="text-xs sm:text-sm text-[#4A5B53] mt-2 leading-relaxed">
                    Participate in monthly community challenges, follow peers, and earn tangible achievements without commercial algorithms.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. SIX COMPREHENSIVE WELLNESS PILLARS (COMPLETELY REDESIGNED NON-REPETITIVE BENTO WITH HIGH-RES PHOTOGRAPHY) */}
      <section className="py-16 sm:py-20 lg:py-24 bg-white border-b border-[#DDE7E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto space-y-2 pb-12">
            <span className="text-xs uppercase tracking-widest font-bold text-[#159B65]">
              Core Capabilities
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#26332D] tracking-tight">
              Six Comprehensive Wellness Pillars
            </h2>
            <p className="text-sm sm:text-base text-[#4A5B53] leading-relaxed">
              Engineered with depth and purpose to support both self-directed athletes and coached clients.
            </p>
          </div>

          <div className="space-y-8">
            {/* Top Split: Pillar 1 (Movement Hero) & Pillar 2 (Fuel Showcase) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              {/* Pillar 1: Workout Tracking (Movement) */}
              <div className="lg:col-span-7 bg-[#F4F8F6] rounded-3xl border border-[#DDE7E2] overflow-hidden shadow-xs flex flex-col justify-between group hover:border-[#159B65]/50 transition-all">
                <div className="relative h-64 sm:h-72 w-full overflow-hidden">
                  <ResilientImage
                    src="https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=1000&q=80"
                    alt="Athlete performing barbell lift with precise biomechanics"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#26332D]/75 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between text-white">
                    <span className="text-xs font-bold uppercase tracking-wider bg-[#159B65] px-3 py-1 rounded-full">
                      Movement
                    </span>
                    <span className="text-xs font-semibold text-white/90">
                      Sets • Reps • RPE • Timers
                    </span>
                  </div>
                </div>

                <div className="p-7 sm:p-8 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-white border border-[#DDE7E2] flex items-center justify-center text-[#159B65] shadow-2xs">
                      <Dumbbell className="w-5 h-5 stroke-[2.5]" />
                    </div>
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-[#159B65]">Pillar 01</span>
                      <h3 className="text-xl sm:text-2xl font-bold text-[#26332D]">Workout Tracking</h3>
                    </div>
                  </div>
                  <p className="text-sm text-[#4A5B53] leading-relaxed">
                    Log strength sets, reps, resistance, and cardio metrics with integrated rest timers and scheduled routine calendars.
                  </p>
                  <div className="pt-2 flex items-center justify-between border-t border-[#DDE7E2]">
                    <span className="text-xs text-[#4A5B53] font-medium">Includes Periodization & Stopwatch</span>
                    <Link
                      to="/features"
                      className="text-xs font-bold text-[#159B65] hover:text-[#159B65] inline-flex items-center gap-1.5"
                    >
                      <span>Explore Details</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>

              {/* Pillar 2: Nutrition & Macros (Fuel) */}
              <div className="lg:col-span-5 bg-white rounded-3xl border border-[#DDE7E2] overflow-hidden shadow-xs flex flex-col justify-between group hover:border-[#159B65]/50 transition-all">
                <div className="relative h-48 w-full overflow-hidden">
                  <ResilientImage
                    src="https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=1000&q=80"
                    alt="Nutrient dense fresh food bowl"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#26332D]/75 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white text-xs">
                    <span className="font-bold bg-[#159B65] px-2.5 py-0.5 rounded-full">Fuel</span>
                    <span className="font-semibold text-white/90">Macro Precision</span>
                  </div>
                </div>

                <div className="p-7 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] flex items-center justify-center text-[#159B65]">
                      <Apple className="w-5 h-5 stroke-[2.5]" />
                    </div>
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-[#159B65]">Pillar 02</span>
                      <h3 className="text-xl font-bold text-[#26332D]">Nutrition & Macros</h3>
                    </div>
                  </div>
                  <p className="text-sm text-[#4A5B53] leading-relaxed">
                    Accurately monitor caloric intake, protein ratios, and micronutrients backed by a structured food ingredient library.
                  </p>
                  <div className="p-3 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] text-xs flex justify-between font-medium">
                    <span className="text-[#26332D]">Mifflin-St Jeor Engine</span>
                    <span className="text-[#159B65] font-bold">Zero AI Guesswork</span>
                  </div>
                </div>

                <div className="p-5 border-t border-[#DDE7E2] bg-[#F4F8F6]/60 flex items-center justify-between">
                  <span className="text-xs text-[#4A5B53]">Admin Curated DB</span>
                  <Link
                    to="/features"
                    className="text-xs font-bold text-[#159B65] hover:text-[#159B65] inline-flex items-center gap-1.5"
                  >
                    <span>Details</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>

            {/* Middle Split: Pillar 3 (Growth / Analytics) & Pillar 4 (Vitality / Recovery) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
              {/* Pillar 3: Progress Analytics (Growth) */}
              <div className="p-7 sm:p-8 rounded-3xl bg-white border border-[#DDE7E2] shadow-xs flex flex-col justify-between group hover:border-[#159B65]/50 transition-all space-y-5">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] flex items-center justify-center text-[#159B65]">
                      <TrendingUp className="w-5 h-5 stroke-[2.5]" />
                    </div>
                    <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#F4F8F6] border border-[#DDE7E2] text-[#4A5B53]">
                      Growth
                    </span>
                  </div>
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#159B65]">Pillar 03</span>
                    <h3 className="text-xl font-bold text-[#26332D]">Progress Analytics</h3>
                  </div>
                  <p className="text-sm text-[#4A5B53] leading-relaxed">
                    Visual volume progression, weekly weigh-ins, transformation photo timelines, and automated summary reports.
                  </p>

                  <div className="p-4 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2] space-y-2">
                    <div className="flex justify-between text-xs font-bold text-[#26332D]">
                      <span>Recharts Volume Progression</span>
                      <span className="text-[#159B65]">+14.2% Strength Index</span>
                    </div>
                    <div className="w-full bg-white h-2 rounded-full overflow-hidden">
                      <div className="bg-[#159B65] h-full w-4/5 rounded-full" />
                    </div>
                  </div>
                </div>

                <div className="pt-5 border-t border-[#DDE7E2] flex items-center justify-between">
                  <span className="text-xs text-[#4A5B53]">jsPDF & CSV Exports</span>
                  <Link
                    to="/features"
                    className="text-xs font-bold text-[#159B65] hover:text-[#159B65] inline-flex items-center gap-1.5"
                  >
                    <span>Explore Details</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              {/* Pillar 4: Health & Recovery (Vitality) */}
              <div className="bg-[#F4F8F6] rounded-3xl border border-[#DDE7E2] overflow-hidden shadow-xs flex flex-col justify-between group hover:border-[#159B65]/50 transition-all">
                <div className="relative h-44 w-full overflow-hidden">
                  <ResilientImage
                    src="https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=1000&q=80"
                    alt="Restorative breathing and yoga recovery"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#26332D]/75 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white text-xs">
                    <span className="font-bold bg-[#159B65] px-2.5 py-0.5 rounded-full">Vitality</span>
                    <span className="font-semibold text-white/90">Circadian Balance</span>
                  </div>
                </div>

                <div className="p-7 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-white border border-[#DDE7E2] flex items-center justify-center text-[#159B65] shadow-2xs">
                      <HeartPulse className="w-5 h-5 stroke-[2.5]" />
                    </div>
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-[#159B65]">Pillar 04</span>
                      <h3 className="text-xl font-bold text-[#26332D]">Health & Recovery</h3>
                    </div>
                  </div>
                  <p className="text-sm text-[#4A5B53] leading-relaxed">
                    Track daily hydration levels, sleep cycle quality, and compute precise rule-based metabolic rates (BMR/TDEE).
                  </p>
                </div>

                <div className="p-5 border-t border-[#DDE7E2] bg-white flex items-center justify-between">
                  <span className="text-xs text-[#4A5B53]">Circadian Sleep Latency</span>
                  <Link
                    to="/features"
                    className="text-xs font-bold text-[#159B65] hover:text-[#159B65] inline-flex items-center gap-1.5"
                  >
                    <span>Explore Details</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>

            {/* Bottom Split: Pillar 5 (Culture) & Pillar 6 (Guidance) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              {/* Pillar 5: Fitness Community (Culture) */}
              <div className="lg:col-span-5 bg-white rounded-3xl border border-[#DDE7E2] overflow-hidden shadow-xs flex flex-col justify-between group hover:border-[#159B65]/50 transition-all">
                <div className="relative h-48 w-full overflow-hidden">
                  <ResilientImage
                    src="https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=1000&q=80"
                    alt="Two athletes encouraging each other during workout"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#26332D]/75 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white text-xs">
                    <span className="font-bold bg-[#159B65] px-2.5 py-0.5 rounded-full">Culture</span>
                    <span className="font-semibold text-white/90">Peer Encouragement</span>
                  </div>
                </div>

                <div className="p-7 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] flex items-center justify-center text-[#159B65]">
                      <Users className="w-5 h-5 stroke-[2.5]" />
                    </div>
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-[#159B65]">Pillar 05</span>
                      <h3 className="text-xl font-bold text-[#26332D]">Fitness Community</h3>
                    </div>
                  </div>
                  <p className="text-sm text-[#4A5B53] leading-relaxed">
                    Engage in motivational challenges, celebrate milestone badges, and exchange verified training tips with peers.
                  </p>
                </div>

                <div className="p-5 border-t border-[#DDE7E2] bg-[#F4F8F6]/60 flex items-center justify-between">
                  <span className="text-xs text-[#4A5B53]">Ad-Free Social Space</span>
                  <Link
                    to="/features"
                    className="text-xs font-bold text-[#159B65] hover:text-[#159B65] inline-flex items-center gap-1.5"
                  >
                    <span>Details</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              {/* Pillar 6: Trainer Consultation (Guidance) */}
              <div className="lg:col-span-7 bg-[#F4F8F6] rounded-3xl border border-[#DDE7E2] overflow-hidden shadow-xs flex flex-col justify-between group hover:border-[#159B65]/50 transition-all">
                <div className="relative h-64 sm:h-72 w-full overflow-hidden">
                  <ResilientImage
                    src="https://images.unsplash.com/photo-1594381898411-846e7d193883?auto=format&fit=crop&w=1000&q=80"
                    alt="Professional trainer reviewing client training log"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#26332D]/75 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between text-white">
                    <span className="text-xs font-bold uppercase tracking-wider bg-[#159B65] px-3 py-1 rounded-full">
                      Guidance
                    </span>
                    <span className="text-xs font-semibold text-white/90">
                      Accredited Vetted Professionals
                    </span>
                  </div>
                </div>

                <div className="p-7 sm:p-8 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-white border border-[#DDE7E2] flex items-center justify-center text-[#159B65] shadow-2xs">
                      <UserCheck className="w-5 h-5 stroke-[2.5]" />
                    </div>
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-[#159B65]">Pillar 06</span>
                      <h3 className="text-xl sm:text-2xl font-bold text-[#26332D]">Trainer Consultation</h3>
                    </div>
                  </div>
                  <p className="text-sm text-[#4A5B53] leading-relaxed">
                    Collaborate with vetted fitness professionals for bespoke workout splits, customized meal protocols, and 1-on-1 reviews.
                  </p>
                  <div className="pt-2 flex items-center justify-between border-t border-[#DDE7E2]">
                    <span className="text-xs text-[#4A5B53] font-medium">Socket.IO Duplex Messaging</span>
                    <Link
                      to="/features"
                      className="text-xs font-bold text-[#159B65] hover:text-[#159B65] inline-flex items-center gap-1.5"
                    >
                      <span>Explore Details</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 4. HOW THE PLATFORM GUIDES YOUR PROGRESS (REDESIGNED METHODOLOGY ROADMAP WITH IMAGERY) */}
      <section className="py-16 sm:py-20 lg:py-24 bg-[#F4F8F6] border-b border-[#DDE7E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-2 pb-12">
            <span className="text-xs uppercase tracking-widest font-bold text-[#159B65] flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5" />
              <span>Structured Methodology</span>
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#26332D] tracking-tight">
              How the Platform Guides Your Progress
            </h2>
            <p className="text-sm sm:text-base text-[#4A5B53] leading-relaxed">
              From day one baseline calculations to long-term milestone achievements.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-7 items-stretch">
            {workflowSteps.map((step, idx) => (
              <div
                key={idx}
                className="bg-white rounded-3xl border border-[#DDE7E2] overflow-hidden shadow-xs flex flex-col justify-between hover:border-[#159B65]/50 hover:shadow-md transition-all group"
              >
                <div>
                  {/* Step Image Thumbnail */}
                  <div className="relative h-40 w-full overflow-hidden">
                    <ResilientImage
                      src={step.image}
                      alt={step.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#26332D]/80 via-[#26332D]/30 to-transparent" />
                    <div className="absolute top-3 left-3 w-8 h-8 rounded-xl bg-white/95 backdrop-blur-xs flex items-center justify-center font-mono font-black text-xs text-[#159B65] shadow-xs">
                      {step.step}
                    </div>
                    <div className="absolute bottom-2.5 left-3 right-3 text-[11px] font-bold text-white tracking-wide">
                      {step.phase}
                    </div>
                  </div>

                  <div className="p-6 space-y-2.5">
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#EBF7F1] text-[#159B65]">
                      {step.tag}
                    </span>
                    <h3 className="text-base font-bold text-[#26332D] leading-snug">
                      {step.title}
                    </h3>
                    <p className="text-xs text-[#4A5B53] leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </div>

                <div className="p-5 border-t border-[#DDE7E2] bg-[#F4F8F6]/60 text-xs font-semibold text-[#159B65] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Phase {idx + 1} Calibrated</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. PLATFORM BENEFITS */}
      <section className="py-16 sm:py-20 lg:py-24 bg-white border-b border-[#DDE7E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            
            <div className="lg:col-span-5 space-y-5">
              <span className="text-xs uppercase tracking-widest font-bold text-[#159B65]">
                Why It Matters
              </span>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#26332D] tracking-tight leading-snug">
                Built Around Principles, Not Gimmicks.
              </h2>
              <p className="text-sm sm:text-base text-[#4A5B53] leading-relaxed">
                We believe health transformation requires reliable measurement, transparent feedback, and human expertise. Discover the structural benefits that set our platform apart.
              </p>
              <div className="pt-1">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 text-sm font-bold text-[#159B65] hover:text-[#159B65]"
                >
                  <span>Learn more about our wellness philosophy</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
              {benefits.map((benefit, idx) => (
                <div
                  key={idx}
                  className="p-6 sm:p-7 rounded-3xl bg-[#F4F8F6] border border-[#DDE7E2] shadow-xs hover:border-[#159B65]/40 hover:bg-white transition-all"
                >
                  <h3 className="text-base font-bold text-[#26332D]">
                    {benefit.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#4A5B53] mt-2.5 leading-relaxed">
                    {benefit.description}
                  </p>
                </div>
              ))}
            </div>

          </div>
        </div>
      </section>

      {/* 6. FITNESS STATISTICS & HIGHLIGHTS */}
      <section className="py-16 bg-[#26332D] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 text-center divide-y lg:divide-y-0 lg:divide-x divide-white/10">
            {stats.map((st, idx) => (
              <div key={idx} className="pt-4 lg:pt-0 lg:px-6 space-y-2">
                <p className="text-4xl sm:text-5xl font-black text-[#159B65] font-mono tracking-tight">
                  {st.value}
                </p>
                <p className="text-base font-bold text-white tracking-wide">
                  {st.label}
                </p>
                <p className="text-xs text-white/70 max-w-[200px] mx-auto leading-relaxed">
                  {st.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. CMS-BACKED COMMUNITY TESTIMONIALS */}
      {(testimonials.length > 0 || testimonialsError) && (
        <section className="py-16 sm:py-20 lg:py-24 bg-white border-b border-[#DDE7E2]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto space-y-2 pb-12">
              <span className="text-xs uppercase tracking-widest font-bold text-[#159B65]">
                Real Perspectives
              </span>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#26332D] tracking-tight">
                Designed for Authentic Training Journeys
              </h2>
              <p className="text-sm sm:text-base text-[#4A5B53] leading-relaxed">
                Published perspectives from athletes and coaches using FitnessTracker.
              </p>
            </div>

            {testimonialsLoading ? (
              <div className="py-8 text-center text-xs font-medium text-[#4A5B53]">
                Loading community perspectives...
              </div>
            ) : testimonials.length > 0 ? (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {testimonials.map((item) => (
                  <div
                    key={item.id}
                    className="bg-[#F4F8F6] p-7 sm:p-8 rounded-3xl border border-[#DDE7E2] shadow-xs flex flex-col justify-between space-y-6 hover:border-[#159B65]/40 transition-colors"
                  >
                    <div className="space-y-4">
                      <span className="inline-block text-[10px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-white border border-[#DDE7E2] text-[#159B65]">
                        {item.tag}
                      </span>
                      <p className="text-sm text-[#26332D] leading-relaxed italic">
                        "{item.quote}"
                      </p>
                    </div>
                    <div className="pt-4 border-t border-[#DDE7E2]">
                      <p className="font-bold text-sm text-[#26332D]">{item.author}</p>
                      {item.role && (
                        <p className="text-xs text-[#159B65] font-medium">{item.role}</p>
                      )}
                      {item.focus && (
                        <p className="text-[11px] text-[#4A5B53] mt-0.5">Focus: {item.focus}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-8 text-center text-xs font-medium text-[#4A5B53]">
                {testimonialsError || 'No testimonials have been published yet.'}
              </p>
            )}
          </div>
        </section>
      )}

      {/* 8. FINAL CALL TO ACTION */}
      <section className="py-16 sm:py-20 bg-[#F4F8F6] text-center">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#DDE7E2] text-xs font-semibold text-[#159B65] shadow-xs">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Ready for Immediate Onboarding</span>
          </div>

          <h2 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-[#26332D] tracking-tight leading-tight">
            Start Your Structured Wellness Journey Today.
          </h2>

          <p className="text-base sm:text-lg text-[#4A5B53] max-w-2xl mx-auto leading-relaxed">
            Gain immediate access to custom workout logs, rule-based nutrition trackers, health calculators, and our supportive community.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <Link
              to="/register"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl text-base font-semibold text-white bg-[#159B65] hover:bg-[#159B65] shadow-sm hover:shadow-md transition-all duration-200"
            >
              <span>Create Free Account</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/pricing"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl text-base font-semibold text-[#26332D] bg-white hover:bg-[#EBF7F1] border border-[#DDE7E2] transition-colors"
            >
              <span>View Membership Tiers</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
