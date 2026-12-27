import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import ResilientImage from '../../../components/common/ResilientImage';
import {
  ArrowRight,
  Dumbbell,
  BookOpen,
  Calendar,
  Timer,
  Apple,
  Database,
  Utensils,
  Droplets,
  Calculator,
  Moon,
  TrendingUp,
  Camera,
  Target,
  BarChart2,
  PieChart,
  FileText,
  Users,
  Trophy,
  Award,
  UserCheck,
  MessageSquare,
  Bell,
  CreditCard,
  CheckCircle2,
  Layers,
  Check,
} from 'lucide-react';

export const FeaturesPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'all' | 'training' | 'nutrition' | 'analytics' | 'community' | 'coaching'>('all');

  return (
    <div className="w-full bg-white text-[#26332D]">
      {/* 1. FEATURES HERO SECTION */}
      <section className="relative pt-8 pb-14 sm:pt-10 sm:pb-16 lg:pt-14 lg:pb-20 bg-[#F4F8F6] border-b border-[#DDE7E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#DDE7E2] text-xs font-semibold text-[#159B65] shadow-xs">
              <Layers className="w-3.5 h-3.5 text-[#159B65]" />
              <span>Full System Capability Catalog</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#26332D] leading-[1.14]">
              23 Precision Disciplines. <br />
              <span className="text-[#159B65]">One Unified Platform.</span>
            </h1>

            <p className="text-base sm:text-lg text-[#4A5B53] leading-relaxed max-w-2xl">
              Explore the complete architectural breakdown of our 23 wellness modules. Built with strict mathematical transparency, role-based security, and verified coaching workflows.
            </p>
          </div>

          {/* Interactive Category Filter Tabs */}
          <div className="mt-10 flex flex-wrap gap-2 pt-6 border-t border-[#DDE7E2]">
            {([
              { id: 'all', label: 'All 23 Features' },
              { id: 'training', label: '1. Training & Movement (4)' },
              { id: 'nutrition', label: '2. Nutrition & Metabolic (6)' },
              { id: 'analytics', label: '3. Analytics & Reports (6)' },
              { id: 'community', label: '4. Community & Badges (3)' },
              { id: 'coaching', label: '5. Coaching & Billing (4)' },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#159B65] text-white shadow-xs'
                    : 'bg-white text-[#4A5B53] border border-[#DDE7E2] hover:bg-[#EBF7F1] hover:text-[#159B65]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 2. CATEGORY 1: TRAINING & MOVEMENT SCIENCE (HERO SPLIT & ZIGZAG COMPOSITION) */}
      {(activeTab === 'all' || activeTab === 'training') && (
        <section className="py-16 sm:py-20 lg:py-24 bg-white border-b border-[#DDE7E2]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-10 border-b border-[#DDE7E2]">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-[#159B65]">
                  Category 01
                </span>
                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#26332D] tracking-tight mt-1">
                  Training & Movement Science
                </h2>
              </div>
              <p className="text-sm text-[#4A5B53] max-w-md leading-relaxed">
                Disciplined routine tracking, progressive overload management, and structured exercise execution.
              </p>
            </div>

            <div className="mt-12 space-y-8">
              {/* Feature 1 & 2: Asymmetric Editorial Split with Action Photography */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                {/* Visual Image Showcase Card with Feature 1 Callout */}
                <div className="lg:col-span-7 bg-[#F4F8F6] rounded-3xl border border-[#DDE7E2] overflow-hidden flex flex-col justify-between shadow-xs">
                  <div className="relative h-64 sm:h-72 w-full overflow-hidden">
                    <ResilientImage
                      src="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1000&q=80"
                      alt="Strength training session with barbell"
                      className="w-full h-full object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#26332D]/70 via-transparent to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-white">
                      <span className="text-xs font-bold uppercase tracking-wider bg-[#159B65] px-2.5 py-1 rounded-full">
                        Movement Discipline
                      </span>
                      <span className="text-xs font-medium text-white/90">
                        Progressive Overload Telemetry
                      </span>
                    </div>
                  </div>

                  <div className="p-7 sm:p-8 space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-white border border-[#DDE7E2] flex items-center justify-center text-[#159B65] shadow-2xs">
                        <Dumbbell className="w-5 h-5 stroke-[2.5]" />
                      </div>
                      <div>
                        <span className="text-xs font-mono font-bold text-[#159B65]">Feature 01</span>
                        <h3 className="text-xl font-bold text-[#26332D]">Workout Management</h3>
                      </div>
                    </div>
                    <p className="text-sm text-[#4A5B53] leading-relaxed">
                      Log individual training sessions with sets, reps, weight resistance, and perceived rate of exertion (RPE). Maintain historical session logs to ensure systematic progressive overload without generative guesswork.
                    </p>
                    <div className="pt-2 flex flex-wrap gap-2">
                      <span className="px-3 py-1 rounded-lg text-xs font-semibold bg-white border border-[#DDE7E2] text-[#26332D]">
                        RPE Intensity (1-10)
                      </span>
                      <span className="px-3 py-1 rounded-lg text-xs font-semibold bg-white border border-[#DDE7E2] text-[#26332D]">
                        Volume Multiplier
                      </span>
                      <span className="px-3 py-1 rounded-lg text-xs font-semibold bg-white border border-[#DDE7E2] text-[#26332D]">
                        Historical Session Comparison
                      </span>
                    </div>
                  </div>
                </div>

                {/* Feature 2: Master Exercise Library */}
                <div className="lg:col-span-5 bg-white p-7 sm:p-8 rounded-3xl border border-[#DDE7E2] flex flex-col justify-between shadow-xs">
                  <div className="space-y-5">
                    <div className="flex items-center justify-between">
                      <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] flex items-center justify-center text-[#159B65]">
                        <BookOpen className="w-5 h-5 stroke-[2.5]" />
                      </div>
                      <span className="text-xs font-mono font-bold text-[#159B65] px-2.5 py-0.5 rounded bg-[#F4F8F6] border border-[#DDE7E2]">
                        Feature 02
                      </span>
                    </div>

                    <h3 className="text-xl font-bold text-[#26332D]">Master Exercise Library</h3>
                    <p className="text-sm text-[#4A5B53] leading-relaxed">
                      Comprehensive master directory of compound and isolation exercises categorized by target muscle group, equipment requirements, mechanics, and form safety cues.
                    </p>

                    <div className="space-y-3 pt-3 border-t border-[#DDE7E2]">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#26332D]">Anatomical Categorization:</p>
                      <div className="grid grid-cols-2 gap-2 text-xs text-[#4A5B53]">
                        <div className="p-2.5 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2]">
                          <span className="font-bold text-[#26332D] block">Posterior Chain</span>
                          Deadlift, Romanian, Hyperextension
                        </div>
                        <div className="p-2.5 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2]">
                          <span className="font-bold text-[#26332D] block">Anterior Core</span>
                          Squat, Lunges, Quadriceps
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-[#DDE7E2] flex items-center justify-between text-xs font-semibold text-[#159B65]">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#159B65]" />
                      <span>Form Safety Rubrics Included</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Feature 3 & 4: Alternating Zigzag Plan & Live Timer Layout */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
                {/* Feature 3: Personalized Workout Plans */}
                <div className="p-7 sm:p-8 rounded-3xl bg-[#F4F8F6] border border-[#DDE7E2] flex flex-col justify-between shadow-xs">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="w-11 h-11 rounded-xl bg-white border border-[#DDE7E2] flex items-center justify-center text-[#159B65] shadow-2xs">
                        <Calendar className="w-5 h-5 stroke-[2.5]" />
                      </div>
                      <span className="text-xs font-mono font-bold text-[#159B65] px-2.5 py-0.5 rounded bg-white border border-[#DDE7E2]">
                        Feature 03
                      </span>
                    </div>

                    <h3 className="text-xl font-bold text-[#26332D]">Personalized Workout Plans</h3>
                    <p className="text-sm text-[#4A5B53] leading-relaxed">
                      Multi-week training programs designed for strength, hypertrophy, or fat loss. Users can follow pre-configured splits or follow bespoke programs assigned directly by their certified trainer.
                    </p>

                    <div className="p-4 rounded-2xl bg-white border border-[#DDE7E2] space-y-2 text-xs">
                      <div className="flex items-center justify-between text-[#26332D] font-bold">
                        <span>Periodization Program</span>
                        <span className="text-[#159B65]">Week 4 of 8</span>
                      </div>
                      <div className="w-full bg-[#F4F8F6] h-2 rounded-full overflow-hidden">
                        <div className="bg-[#159B65] h-full w-1/2 rounded-full" />
                      </div>
                      <div className="flex justify-between text-[11px] text-[#4A5B53]">
                        <span>Hypertrophy Block</span>
                        <span>Next: Deload Week</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-6 mt-4 border-t border-[#DDE7E2] flex flex-wrap gap-2 text-xs text-[#26332D]">
                    <span className="px-2.5 py-1 rounded-md bg-white border border-[#DDE7E2]">Periodization Splits</span>
                    <span className="px-2.5 py-1 rounded-md bg-white border border-[#DDE7E2]">Trainer Assignment</span>
                  </div>
                </div>

                {/* Feature 4: Workout Calendar & Live Timer */}
                <div className="p-7 sm:p-8 rounded-3xl bg-white border border-[#DDE7E2] flex flex-col justify-between shadow-xs">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] flex items-center justify-center text-[#159B65]">
                        <Timer className="w-5 h-5 stroke-[2.5]" />
                      </div>
                      <span className="text-xs font-mono font-bold text-[#159B65] px-2.5 py-0.5 rounded bg-[#F4F8F6] border border-[#DDE7E2]">
                        Feature 04
                      </span>
                    </div>

                    <h3 className="text-xl font-bold text-[#26332D]">Workout Calendar & Live Timer</h3>
                    <p className="text-sm text-[#4A5B53] leading-relaxed">
                      Interactive calendar scheduling powered by FullCalendar alongside an active in-session execution timer with auditory rest cues and live interval tracking.
                    </p>

                    <div className="p-4 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2] flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-white border border-[#DDE7E2] flex items-center justify-center text-[#159B65] font-mono font-bold text-xs">
                          90s
                        </div>
                        <div>
                          <p className="text-xs font-bold text-[#26332D]">Inter-Set Rest Timer</p>
                          <p className="text-[11px] text-[#159B65] font-medium">Auditory Cue Triggered</p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-[#EBF7F1] text-[#159B65]">
                        Active Sync
                      </span>
                    </div>
                  </div>

                  <div className="pt-6 mt-4 border-t border-[#DDE7E2] flex flex-wrap gap-2 text-xs text-[#26332D]">
                    <span className="px-2.5 py-1 rounded-md bg-[#F4F8F6] border border-[#DDE7E2]">FullCalendar Sync</span>
                    <span className="px-2.5 py-1 rounded-md bg-[#F4F8F6] border border-[#DDE7E2]">Interval Alerts</span>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </section>
      )}

      {/* 3. CATEGORY 2: NUTRITION & METABOLIC FUEL (BENTO SHOWCASE WITH FRESH NUTRITION IMAGERY) */}
      {(activeTab === 'all' || activeTab === 'nutrition') && (
        <section className="py-16 sm:py-20 lg:py-24 bg-[#F4F8F6] border-b border-[#DDE7E2]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-10 border-b border-[#DDE7E2]">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-[#159B65]">
                  Category 02
                </span>
                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#26332D] tracking-tight mt-1">
                  Nutrition, Hydration & Metabolic Science
                </h2>
              </div>
              <p className="text-sm text-[#4A5B53] max-w-md leading-relaxed">
                Transparent macronutrient tracking, rule-based caloric expenditure, hydration, and circadian rest.
              </p>
            </div>

            <div className="mt-12 space-y-8">
              {/* Top Hero Bento: Nutrition Tracking & Meal Planner with Food Photography */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                {/* Hero Nutrition Spotlight */}
                <div className="lg:col-span-7 bg-white rounded-3xl border border-[#DDE7E2] overflow-hidden shadow-xs flex flex-col justify-between">
                  <div className="p-7 sm:p-8 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] flex items-center justify-center text-[#159B65]">
                        <Apple className="w-5 h-5 stroke-[2.5]" />
                      </div>
                      <span className="text-xs font-mono font-bold text-[#159B65] px-2.5 py-0.5 rounded bg-[#F4F8F6] border border-[#DDE7E2]">
                        Feature 05
                      </span>
                    </div>

                    <h3 className="text-2xl font-bold text-[#26332D]">Nutrition & Macro Tracking</h3>
                    <p className="text-sm text-[#4A5B53] leading-relaxed">
                      Log breakfast, lunch, dinner, and snacks with automated computation of total calories, protein, carbohydrates, fats, and fiber balance without arbitrary AI hallucinations.
                    </p>

                    {/* Macro ratio preview bar */}
                    <div className="p-4 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2] space-y-2">
                      <div className="flex justify-between text-xs font-bold text-[#26332D]">
                        <span>Daily Macronutrient Target Balance</span>
                        <span className="text-[#159B65]">2,350 kcal Total</span>
                      </div>
                      <div className="flex h-3 rounded-full overflow-hidden gap-0.5">
                        <div className="bg-[#159B65] w-[35%]" title="Protein 35%" />
                        <div className="bg-[#4A5B53] w-[45%]" title="Carbohydrates 45%" />
                        <div className="bg-[#EBF7F1] w-[20%]" title="Fats 20%" />
                      </div>
                      <div className="flex justify-between text-[11px] text-[#4A5B53] pt-1">
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#159B65]" /> Protein: 180g (35%)</span>
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#4A5B53]" /> Carbs: 235g (45%)</span>
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#EBF7F1]" /> Fat: 65g (20%)</span>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-[#DDE7E2] bg-[#F4F8F6]/60 px-7 py-4 flex items-center justify-between text-xs font-medium text-[#4A5B53]">
                    <span>Automated Micronutrient Adherence</span>
                    <span className="text-[#159B65] font-bold">100% Deterministic Math</span>
                  </div>
                </div>

                {/* Feature 7: Tailored Meal Planner with Photography */}
                <div className="lg:col-span-5 bg-white rounded-3xl border border-[#DDE7E2] overflow-hidden shadow-xs flex flex-col justify-between">
                  <div className="relative h-48 w-full overflow-hidden">
                    <ResilientImage
                      src="https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=1000&q=80"
                      alt="Wholesome colorful meal prep bowls"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#26332D]/70 via-transparent to-transparent" />
                    <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white text-xs">
                      <span className="font-bold bg-[#159B65] px-2 py-0.5 rounded">Meal Architecture</span>
                      <span className="font-mono text-white/90">Feature 07</span>
                    </div>
                  </div>

                  <div className="p-7 space-y-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-[#EBF7F1] flex items-center justify-center text-[#159B65]">
                        <Utensils className="w-4 h-4 stroke-[2.5]" />
                      </div>
                      <h3 className="text-xl font-bold text-[#26332D]">Tailored Meal Planner</h3>
                    </div>
                    <p className="text-sm text-[#4A5B53] leading-relaxed">
                      Map out daily and weekly meals in advance. Seamlessly follow custom diet plans assigned by certified trainers matching your dietary preferences.
                    </p>
                  </div>

                  <div className="p-5 bg-[#F4F8F6] border-t border-[#DDE7E2] text-xs font-semibold text-[#159B65] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Trainer Diet Blueprint Sync Enabled</span>
                  </div>
                </div>
              </div>

              {/* Asymmetric 4-Card Matrix for Food DB, Hydration, Calculators, Sleep */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Feature 6: Verified Food Database */}
                <div className="bg-white p-6 rounded-3xl border border-[#DDE7E2] shadow-xs flex flex-col justify-between space-y-4 hover:border-[#159B65]/40 transition-colors">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-[#EBF7F1] flex items-center justify-center text-[#159B65]">
                        <Database className="w-5 h-5 stroke-[2]" />
                      </div>
                      <span className="text-[11px] font-mono font-bold text-[#159B65]">06</span>
                    </div>
                    <h4 className="text-base font-bold text-[#26332D]">Verified Food DB</h4>
                    <p className="text-xs text-[#4A5B53] leading-relaxed">
                      Search standardized food items and raw ingredients curated by administrators to eliminate inaccurate crowd-sourced entries.
                    </p>
                  </div>
                  <span className="text-[10px] uppercase font-bold text-[#159B65] px-2 py-0.5 rounded bg-[#EBF7F1] inline-block w-fit">
                    Admin Curated
                  </span>
                </div>

                {/* Feature 8: Water Intake Tracker */}
                <div className="bg-white p-6 rounded-3xl border border-[#DDE7E2] shadow-xs flex flex-col justify-between space-y-4 hover:border-[#159B65]/40 transition-colors">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-[#EBF7F1] flex items-center justify-center text-[#159B65]">
                        <Droplets className="w-5 h-5 stroke-[2]" />
                      </div>
                      <span className="text-[11px] font-mono font-bold text-[#159B65]">08</span>
                    </div>
                    <h4 className="text-base font-bold text-[#26332D]">Water Intake Tracker</h4>
                    <p className="text-xs text-[#4A5B53] leading-relaxed">
                      Monitor daily hydration targets in milliliters or ounces, with dynamic target adjustment based on workout strain and temperature.
                    </p>
                  </div>
                  <span className="text-[10px] uppercase font-bold text-[#159B65] px-2 py-0.5 rounded bg-[#EBF7F1] inline-block w-fit">
                    Dynamic Targets
                  </span>
                </div>

                {/* Feature 9: Health Calculators */}
                <div className="bg-white p-6 rounded-3xl border border-[#DDE7E2] shadow-xs flex flex-col justify-between space-y-4 hover:border-[#159B65]/40 transition-colors">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-[#EBF7F1] flex items-center justify-center text-[#159B65]">
                        <Calculator className="w-5 h-5 stroke-[2]" />
                      </div>
                      <span className="text-[11px] font-mono font-bold text-[#159B65]">09</span>
                    </div>
                    <h4 className="text-base font-bold text-[#26332D]">Health Calculators</h4>
                    <p className="text-xs text-[#4A5B53] leading-relaxed">
                      Rule-based deterministic calculators for BMI, Basal Metabolic Rate (Mifflin-St Jeor), TDEE, and optimal macro distributions.
                    </p>
                  </div>
                  <span className="text-[10px] uppercase font-bold text-[#159B65] px-2 py-0.5 rounded bg-[#EBF7F1] inline-block w-fit">
                    Mifflin-St Jeor
                  </span>
                </div>

                {/* Feature 10: Sleep & Recovery Tracker */}
                <div className="bg-white p-6 rounded-3xl border border-[#DDE7E2] shadow-xs flex flex-col justify-between space-y-4 hover:border-[#159B65]/40 transition-colors">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-[#EBF7F1] flex items-center justify-center text-[#159B65]">
                        <Moon className="w-5 h-5 stroke-[2]" />
                      </div>
                      <span className="text-[11px] font-mono font-bold text-[#159B65]">10</span>
                    </div>
                    <h4 className="text-base font-bold text-[#26332D]">Sleep & Recovery Tracker</h4>
                    <p className="text-xs text-[#4A5B53] leading-relaxed">
                      Record nocturnal sleep duration, rest quality ratings, and analyze sleep-to-recovery correlation over 30-day moving averages.
                    </p>
                  </div>
                  <span className="text-[10px] uppercase font-bold text-[#159B65] px-2 py-0.5 rounded bg-[#EBF7F1] inline-block w-fit">
                    Circadian Latency
                  </span>
                </div>
              </div>
            </div>

          </div>
        </section>
      )}

      {/* 4. CATEGORY 3: ANALYTICS, MILESTONES & EXPORTS (DASHBOARD-STYLE TELEMETRY SHOWCASE) */}
      {(activeTab === 'all' || activeTab === 'analytics') && (
        <section className="py-16 sm:py-20 lg:py-24 bg-white border-b border-[#DDE7E2]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-10 border-b border-[#DDE7E2]">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-[#159B65]">
                  Category 03
                </span>
                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#26332D] tracking-tight mt-1">
                  Analytics, Milestones & Exportable Reports
                </h2>
              </div>
              <p className="text-sm text-[#4A5B53] max-w-md leading-relaxed">
                Rich interactive visualizations powered by Recharts and exportable health summaries via jsPDF and PapaParse.
              </p>
            </div>

            <div className="mt-12 space-y-8">
              {/* Top Row: Visual Interactive Analytics Double Showcase */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
                {/* Feature 14: Workout Analytics */}
                <div className="p-7 sm:p-8 rounded-3xl bg-[#F4F8F6] border border-[#DDE7E2] shadow-xs flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="w-11 h-11 rounded-xl bg-white border border-[#DDE7E2] flex items-center justify-center text-[#159B65] shadow-2xs">
                        <BarChart2 className="w-5 h-5 stroke-[2.5]" />
                      </div>
                      <span className="text-xs font-mono font-bold text-[#159B65] px-2.5 py-0.5 rounded bg-white border border-[#DDE7E2]">
                        Feature 14
                      </span>
                    </div>

                    <h3 className="text-xl font-bold text-[#26332D]">Workout Volume Analytics</h3>
                    <p className="text-sm text-[#4A5B53] leading-relaxed">
                      Recharts-driven volume load charts, muscle split frequency distribution, and historical exercise progression curves over custom date ranges.
                    </p>

                    {/* Illustrative Recharts volume chart layout */}
                    <div className="p-5 rounded-2xl bg-white border border-[#DDE7E2] space-y-3">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-[#26332D]">Weekly Volume Load (kg)</span>
                        <span className="text-[#159B65] font-bold">Chart Layout Preview</span>
                      </div>
                      <div className="flex items-end justify-between h-20 pt-2 gap-2 border-b border-[#DDE7E2] pb-1">
                        {[45, 60, 52, 75, 80, 92, 100].map((h, i) => (
                          <div key={i} className="flex-1 flex flex-col items-center gap-1">
                            <div
                              className="w-full bg-[#159B65] rounded-t-sm transition-all"
                              style={{ height: `${h}%` }}
                            />
                            <span className="text-[9px] text-[#4A5B53]">W{i+1}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="pt-5 border-t border-[#DDE7E2] text-xs font-semibold text-[#159B65] flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Real-Time Recharts Rendering</span>
                  </div>
                </div>

                {/* Feature 15: Nutrition Analytics */}
                <div className="p-7 sm:p-8 rounded-3xl bg-white border border-[#DDE7E2] shadow-xs flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] flex items-center justify-center text-[#159B65]">
                        <PieChart className="w-5 h-5 stroke-[2.5]" />
                      </div>
                      <span className="text-xs font-mono font-bold text-[#159B65] px-2.5 py-0.5 rounded bg-[#F4F8F6] border border-[#DDE7E2]">
                        Feature 15
                      </span>
                    </div>

                    <h3 className="text-xl font-bold text-[#26332D]">Nutrition & Adherence Graphs</h3>
                    <p className="text-sm text-[#4A5B53] leading-relaxed">
                      Visual caloric surplus/deficit breakdowns, weekly macronutrient adherence graphs, and micronutrient consistency heatmaps.
                    </p>

                    <div className="p-5 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2] space-y-3">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-[#26332D]">Caloric Budget Adherence</span>
                        <span className="text-[#159B65] font-bold">96% Accuracy</span>
                      </div>
                      <div className="grid grid-cols-7 gap-1.5">
                        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, idx) => (
                          <div key={idx} className="p-2 rounded-lg bg-white border border-[#DDE7E2] text-center">
                            <span className="text-[10px] text-[#4A5B53] block font-bold">{day}</span>
                            <Check className="w-4 h-4 mx-auto text-[#159B65]" />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="pt-5 border-t border-[#DDE7E2] text-xs font-semibold text-[#159B65] flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Calculated Thermodynamic Adherence</span>
                  </div>
                </div>
              </div>

              {/* Middle Row: Photo Vault & Goals with Athletic Imagery */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                {/* Feature 12: Transformation Photo Vault */}
                <div className="lg:col-span-6 bg-[#F4F8F6] rounded-3xl border border-[#DDE7E2] overflow-hidden shadow-xs flex flex-col justify-between">
                  <div className="relative h-56 w-full overflow-hidden">
                    <ResilientImage
                      src="https://images.unsplash.com/photo-1550345332-09e3ac987658?auto=format&fit=crop&w=1000&q=80"
                      alt="Athlete stretching in sunlight demonstrating physical transformation"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#26332D]/70 via-transparent to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-white text-xs">
                      <span className="font-bold bg-[#159B65] px-2.5 py-1 rounded-full">Secure Privacy Vault</span>
                      <span className="font-mono text-white/90">Feature 12</span>
                    </div>
                  </div>

                  <div className="p-7 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-white border border-[#DDE7E2] flex items-center justify-center text-[#159B65] shadow-2xs">
                        <Camera className="w-5 h-5 stroke-[2]" />
                      </div>
                      <h3 className="text-xl font-bold text-[#26332D]">Body Transformation Vault</h3>
                    </div>
                    <p className="text-sm text-[#4A5B53] leading-relaxed">
                      Secure visual photo vault supporting side-by-side date comparisons (front, side, back) with privacy-protected local and cloud storage.
                    </p>
                  </div>

                  <div className="p-5 border-t border-[#DDE7E2] bg-white flex items-center justify-between text-xs font-medium text-[#4A5B53]">
                    <span>Multi-Angle Side-by-Side Slider</span>
                    <span className="text-[#159B65] font-bold">Encrypted Storage</span>
                  </div>
                </div>

                {/* Feature 13: Milestone Fitness Goals */}
                <div className="lg:col-span-6 bg-white p-7 sm:p-8 rounded-3xl border border-[#DDE7E2] shadow-xs flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] flex items-center justify-center text-[#159B65]">
                        <Target className="w-5 h-5 stroke-[2.5]" />
                      </div>
                      <span className="text-xs font-mono font-bold text-[#159B65] px-2.5 py-0.5 rounded bg-[#F4F8F6] border border-[#DDE7E2]">
                        Feature 13
                      </span>
                    </div>

                    <h3 className="text-xl font-bold text-[#26332D]">Milestone Fitness Goals</h3>
                    <p className="text-sm text-[#4A5B53] leading-relaxed">
                      Establish target weight, lifting 1RM milestones, and weekly workout frequency targets with real-time percentage completion indicators.
                    </p>

                    <div className="space-y-3 pt-2">
                      <div className="p-3 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] flex items-center justify-between text-xs">
                        <div>
                          <span className="font-bold text-[#26332D] block">Back Squat 1RM Goal</span>
                          <span className="text-[#4A5B53]">Current: 140kg • Target: 150kg</span>
                        </div>
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#EBF7F1] text-[#159B65]">
                          93% Complete
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] flex items-center justify-between text-xs">
                        <div>
                          <span className="font-bold text-[#26332D] block">Target Body Fat Range</span>
                          <span className="text-[#4A5B53]">Current: 14.8% • Target: 12.0%</span>
                        </div>
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#EBF7F1] text-[#159B65]">
                          On Track
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-5 border-t border-[#DDE7E2] flex items-center gap-2 text-xs font-semibold text-[#159B65]">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Real-Time Progress Recalculation</span>
                  </div>
                </div>
              </div>

              {/* Bottom Row: Feature 11 & Feature 16 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
                {/* Feature 11: Fitness Progress Tracking */}
                <div className="p-7 rounded-3xl bg-[#F4F8F6] border border-[#DDE7E2] shadow-xs flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-white border border-[#DDE7E2] flex items-center justify-center text-[#159B65] shadow-2xs">
                        <TrendingUp className="w-5 h-5 stroke-[2]" />
                      </div>
                      <span className="text-xs font-mono font-bold text-[#159B65]">Feature 11</span>
                    </div>
                    <h4 className="text-lg font-bold text-[#26332D]">Progress Metric Tracking</h4>
                    <p className="text-sm text-[#4A5B53] leading-relaxed">
                      Track body weight weigh-ins, circumference measurements (chest, waist, hips, arms, thighs), and body fat percentage trends.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs font-medium">
                    <span className="px-2.5 py-1 rounded-md bg-white border border-[#DDE7E2] text-[#26332D]">Circumference Log</span>
                    <span className="px-2.5 py-1 rounded-md bg-white border border-[#DDE7E2] text-[#26332D]">Body Fat Trendline</span>
                  </div>
                </div>

                {/* Feature 16: Exportable Fitness Reports */}
                <div className="p-7 rounded-3xl bg-white border border-[#DDE7E2] shadow-xs flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-[#EBF7F1] flex items-center justify-center text-[#159B65]">
                        <FileText className="w-5 h-5 stroke-[2]" />
                      </div>
                      <span className="text-xs font-mono font-bold text-[#159B65]">Feature 16</span>
                    </div>
                    <h4 className="text-lg font-bold text-[#26332D]">Exportable Fitness Reports</h4>
                    <p className="text-sm text-[#4A5B53] leading-relaxed">
                      Generate beautiful formatted PDF digests with jsPDF and raw CSV workout histories with PapaParse for personal archiving or medical review.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs font-medium">
                    <span className="px-2.5 py-1 rounded-md bg-[#F4F8F6] border border-[#DDE7E2] text-[#159B65] font-bold">jsPDF Formatted</span>
                    <span className="px-2.5 py-1 rounded-md bg-[#F4F8F6] border border-[#DDE7E2] text-[#26332D]">PapaParse CSV</span>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </section>
      )}

      {/* 5. CATEGORY 4: COMMUNITY & GAMIFICATION (TRIPTYCH SOCIAL STAGE) */}
      {(activeTab === 'all' || activeTab === 'community') && (
        <section className="py-16 sm:py-20 lg:py-24 bg-[#F4F8F6] border-b border-[#DDE7E2]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-10 border-b border-[#DDE7E2]">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-[#159B65]">
                  Category 04
                </span>
                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#26332D] tracking-tight mt-1">
                  Community, Gamification & Social Connection
                </h2>
              </div>
              <p className="text-sm text-[#4A5B53] max-w-md leading-relaxed">
                Encouraging peer community spaces without ad algorithms or toxic vanity metrics.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              {/* Feature 17: Wide Centerpiece Card with Community Imagery */}
              <div className="lg:col-span-6 bg-white rounded-3xl border border-[#DDE7E2] overflow-hidden shadow-xs flex flex-col justify-between">
                <div className="relative h-60 w-full overflow-hidden">
                  <ResilientImage
                    src="https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=1000&q=80"
                    alt="Active community members training together in gym"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#26332D]/75 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-white text-xs">
                    <span className="font-bold bg-[#159B65] px-2.5 py-1 rounded-full">Community Energy</span>
                    <span className="font-mono text-white/90">Feature 17</span>
                  </div>
                </div>

                <div className="p-7 sm:p-8 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] flex items-center justify-center text-[#159B65]">
                      <Users className="w-5 h-5 stroke-[2.5]" />
                    </div>
                    <div>
                      <span className="text-xs font-mono font-bold text-[#159B65]">Feature 17</span>
                      <h3 className="text-xl font-bold text-[#26332D]">Fitness Community Feed</h3>
                    </div>
                  </div>
                  <p className="text-sm text-[#4A5B53] leading-relaxed">
                    Share completed training workouts, ask nutrition questions, and cheer on peers. Full post creation, comments, and follow relationships without commercial algorithms or product placements.
                  </p>
                  <div className="p-3.5 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] text-xs text-[#26332D] flex items-center justify-between">
                    <span className="font-semibold">Recent Share: Marcus completed 5x5 Deadlifts</span>
                    <span className="text-[#159B65] font-bold">14 Cheers</span>
                  </div>
                </div>

                <div className="p-5 border-t border-[#DDE7E2] bg-[#F4F8F6]/60 flex items-center gap-2 text-xs font-semibold text-[#159B65]">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Transparent Peer Connection</span>
                </div>
              </div>

              {/* Right Side: Feature 18 & 19 Flanking Showcase */}
              <div className="lg:col-span-6 space-y-8 flex flex-col justify-between">
                {/* Feature 18: Challenges & Leaderboards */}
                <div className="p-7 sm:p-8 rounded-3xl bg-white border border-[#DDE7E2] shadow-xs flex-1 flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] flex items-center justify-center text-[#159B65]">
                        <Trophy className="w-5 h-5 stroke-[2.5]" />
                      </div>
                      <span className="text-xs font-mono font-bold text-[#159B65] px-2.5 py-0.5 rounded bg-[#F4F8F6] border border-[#DDE7E2]">
                        Feature 18
                      </span>
                    </div>

                    <h3 className="text-xl font-bold text-[#26332D]">Challenges & Leaderboards</h3>
                    <p className="text-sm text-[#4A5B53] leading-relaxed">
                      Join platform-wide and trainer-hosted fitness challenges (e.g., 30-Day Consistency, 100km Running) with real-time leaderboard rankings.
                    </p>

                    <div className="p-3.5 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] flex items-center justify-between text-xs">
                      <span className="font-bold text-[#26332D]">Active: 30-Day Consistency Cup</span>
                      <span className="text-[#159B65] font-bold">Rank #4 / 128</span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#DDE7E2] flex flex-wrap gap-2 text-xs text-[#26332D]">
                    <span className="px-2.5 py-1 rounded-md bg-[#F4F8F6] border border-[#DDE7E2]">Live Leaderboard Sync</span>
                    <span className="px-2.5 py-1 rounded-md bg-[#F4F8F6] border border-[#DDE7E2]">Trainer Challenges</span>
                  </div>
                </div>

                {/* Feature 19: Achievements & Badges */}
                <div className="p-7 sm:p-8 rounded-3xl bg-white border border-[#DDE7E2] shadow-xs flex-1 flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] flex items-center justify-center text-[#159B65]">
                        <Award className="w-5 h-5 stroke-[2.5]" />
                      </div>
                      <span className="text-xs font-mono font-bold text-[#159B65] px-2.5 py-0.5 rounded bg-[#F4F8F6] border border-[#DDE7E2]">
                        Feature 19
                      </span>
                    </div>

                    <h3 className="text-xl font-bold text-[#26332D]">Achievements & Badges</h3>
                    <p className="text-sm text-[#4A5B53] leading-relaxed">
                      Earn unlockable milestone badges for consecutive logging streaks, weight records, volume thresholds, and challenge completions.
                    </p>

                    <div className="flex flex-wrap gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 p-2 rounded-lg bg-[#EBF7F1] text-[#159B65] font-bold border border-[#159B65]/30">
                        <Award className="w-3.5 h-3.5" /> 60-Day Streak
                      </span>
                      <span className="inline-flex items-center gap-1.5 p-2 rounded-lg bg-[#EBF7F1] text-[#159B65] font-bold border border-[#159B65]/30">
                        <Dumbbell className="w-3.5 h-3.5" /> 10-Ton Club
                      </span>
                      <span className="inline-flex items-center gap-1.5 p-2 rounded-lg bg-[#EBF7F1] text-[#159B65] font-bold border border-[#159B65]/30">
                        <Droplets className="w-3.5 h-3.5" /> Hydration Pro
                      </span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#DDE7E2] flex items-center gap-1.5 text-xs font-semibold text-[#159B65]">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Non-Intrusive Positive Reinforcement</span>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </section>
      )}

      {/* 6. CATEGORY 5: COACHING, COMMUNICATION & BILLING (ALTERNATING ZIGZAG WITH COACHING IMAGERY) */}
      {(activeTab === 'all' || activeTab === 'coaching') && (
        <section className="py-16 sm:py-20 lg:py-24 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-10 border-b border-[#DDE7E2]">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-[#159B65]">
                  Category 05
                </span>
                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#26332D] tracking-tight mt-1">
                  Trainer Collaboration, Messaging & Billing
                </h2>
              </div>
              <p className="text-sm text-[#4A5B53] max-w-md leading-relaxed">
                Verified trainer coaching channels, real-time messaging, and a transparent payment ledger.
              </p>
            </div>

            <div className="mt-12 space-y-10">
              {/* Row 1: Left Imagery + Right Feature 20 & 21 Details */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                <div className="lg:col-span-5 bg-[#F4F8F6] rounded-3xl border border-[#DDE7E2] overflow-hidden shadow-xs relative min-h-[300px]">
                  <ResilientImage
                    src="https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=1000&q=80"
                    alt="Professional trainer consulting with athlete"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#26332D]/75 via-[#26332D]/20 to-transparent" />
                  <div className="absolute bottom-5 left-5 right-5 text-white space-y-1">
                    <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider bg-[#159B65] px-2.5 py-1 rounded-full">
                      Accredited Mentorship
                    </span>
                    <h4 className="text-lg font-bold">Admin-Verified Coaching</h4>
                    <p className="text-xs text-white/80">Every certified trainer undergoes document credential inspection.</p>
                  </div>
                </div>

                <div className="lg:col-span-7 space-y-6 flex flex-col justify-between">
                  {/* Feature 20 */}
                  <div className="p-7 sm:p-8 rounded-3xl bg-[#F4F8F6] border border-[#DDE7E2] shadow-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="w-11 h-11 rounded-xl bg-white border border-[#DDE7E2] flex items-center justify-center text-[#159B65] shadow-2xs">
                        <UserCheck className="w-5 h-5 stroke-[2.5]" />
                      </div>
                      <span className="text-xs font-mono font-bold text-[#159B65] px-2.5 py-0.5 rounded bg-white border border-[#DDE7E2]">
                        Feature 20
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-[#26332D]">Trainer Booking & Consultation</h3>
                    <p className="text-sm text-[#4A5B53] leading-relaxed">
                      Browse accredited trainers with administrator-verified certifications, view public hourly consultation rates, and book appointment slots directly in the interface.
                    </p>
                    <div className="pt-2 flex flex-wrap gap-2 text-xs">
                      <span className="px-2.5 py-1 rounded bg-white border border-[#DDE7E2] text-[#26332D]">Certification Review</span>
                      <span className="px-2.5 py-1 rounded bg-white border border-[#DDE7E2] text-[#26332D]">Direct Calendar Booking</span>
                    </div>
                  </div>

                  {/* Feature 21 */}
                  <div className="p-7 sm:p-8 rounded-3xl bg-white border border-[#DDE7E2] shadow-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] flex items-center justify-center text-[#159B65]">
                        <MessageSquare className="w-5 h-5 stroke-[2.5]" />
                      </div>
                      <span className="text-xs font-mono font-bold text-[#159B65] px-2.5 py-0.5 rounded bg-[#F4F8F6] border border-[#DDE7E2]">
                        Feature 21
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-[#26332D]">Real-Time Chat Messaging</h3>
                    <p className="text-sm text-[#4A5B53] leading-relaxed">
                      Direct duplex messaging powered by Socket.IO between users and their assigned trainers for workout feedback, video form reviews, and plan adjustments.
                    </p>
                    <div className="p-3 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] flex items-center justify-between text-xs">
                      <span className="text-[#4A5B53]">Socket.IO Real-Time Stream</span>
                      <span className="text-[#159B65] font-bold">Duplex Encryption</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Row 2: Reversed Zigzag for Feature 22 & 23 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
                {/* Feature 22: Notifications & Reminders */}
                <div className="p-7 sm:p-8 rounded-3xl bg-white border border-[#DDE7E2] shadow-xs flex flex-col justify-between space-y-4">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] flex items-center justify-center text-[#159B65]">
                        <Bell className="w-5 h-5 stroke-[2.5]" />
                      </div>
                      <span className="text-xs font-mono font-bold text-[#159B65] px-2.5 py-0.5 rounded bg-[#F4F8F6] border border-[#DDE7E2]">
                        Feature 22
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-[#26332D]">Notifications & Reminders</h3>
                    <p className="text-sm text-[#4A5B53] leading-relaxed">
                      Configurable in-app alerts and notifications for upcoming scheduled workouts, hydration checkpoints, and trainer updates.
                    </p>
                    <div className="space-y-2 pt-2">
                      <div className="p-3 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] flex items-center gap-3 text-xs">
                        <span className="w-2 h-2 rounded-full bg-[#159B65]" />
                        <span className="text-[#26332D] font-medium">Session reminder: Upper Body Power today at 5:00 PM</span>
                      </div>
                    </div>
                  </div>
                  <div className="pt-4 border-t border-[#DDE7E2] text-xs font-semibold text-[#159B65] flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>User-Configurable Cadence</span>
                  </div>
                </div>

                {/* Feature 23: Membership & Billing Ledger */}
                <div className="p-7 sm:p-8 rounded-3xl bg-[#F4F8F6] border border-[#DDE7E2] shadow-xs flex flex-col justify-between space-y-4">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="w-11 h-11 rounded-xl bg-white border border-[#DDE7E2] flex items-center justify-center text-[#159B65] shadow-2xs">
                        <CreditCard className="w-5 h-5 stroke-[2.5]" />
                      </div>
                      <span className="text-xs font-mono font-bold text-[#159B65] px-2.5 py-0.5 rounded bg-white border border-[#DDE7E2]">
                        Feature 23
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-[#26332D]">Membership & Billing Ledger</h3>
                    <p className="text-sm text-[#4A5B53] leading-relaxed">
                      Manage plan upgrades across Free, Basic, Premium, and Pro tiers with persisted subscriptions, a payment ledger, and promotional coupon support.
                    </p>
                    <div className="p-3.5 rounded-xl bg-white border border-[#DDE7E2] flex items-center justify-between text-xs">
                      <span className="font-bold text-[#26332D]">Persisted Payment Records</span>
                      <span className="text-[#159B65] font-bold">No External Charges</span>
                    </div>
                  </div>
                  <div className="pt-4 border-t border-[#DDE7E2] text-xs font-semibold text-[#159B65] flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Instant Tier Upgrades & Downgrades</span>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </section>
      )}

      {/* 7. FINAL CALL TO ACTION */}
      <section className="py-16 sm:py-20 bg-[#F4F8F6] border-t border-[#DDE7E2] text-center">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#26332D] tracking-tight">
            Ready to Explore the Platform in Action?
          </h2>
          <p className="text-base sm:text-lg text-[#4A5B53] max-w-2xl mx-auto leading-relaxed">
            Choose your membership plan or begin with our generous free tier today.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/pricing"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl text-base font-semibold text-white bg-[#159B65] hover:bg-[#159B65] shadow-sm hover:shadow-md transition-all"
            >
              <span>Compare Pricing Plans</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl text-base font-semibold text-[#26332D] bg-white hover:bg-[#EBF7F1] border border-[#DDE7E2] transition-colors"
            >
              <span>Create Free Account</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default FeaturesPage;
