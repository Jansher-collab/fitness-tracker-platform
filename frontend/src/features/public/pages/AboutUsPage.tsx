import React from 'react';
import { Link } from 'react-router-dom';
import ResilientImage from '../../../components/common/ResilientImage';
import {
  ArrowRight,
  Compass,
  Heart,
  Scale,
  Sparkles,
  Award,
  CheckCircle2,
  Lock,
  Zap,
  Target,
  Activity,
  Cpu,
} from 'lucide-react';

export const AboutUsPage: React.FC = () => {
  const coreValues = [
    {
      title: 'Scientific Determinism',
      description: 'We believe health metrics should be predictable and mathematically verifiable. We rely on established formulas like Mifflin-St Jeor rather than erratic generative guesses.',
      icon: Scale,
      tag: 'Deterministic Math',
      accent: 'emerald'
    },
    {
      title: 'Human-Centered Coaching',
      description: 'Technology should empower human trainers, not replace them. We bridge clients with certified fitness professionals to provide real empathy and accountability.',
      icon: Heart,
      tag: 'Verified Mentorship',
      accent: 'sage'
    },
    {
      title: 'Sustainable Habituation',
      description: 'Fitness is a lifelong journey. We reject dangerous crash diets and unsustainable workout regimens in favor of progressive overload and circadian balance.',
      icon: Compass,
      tag: 'Progressive Overload',
      accent: 'sage'
    },
    {
      title: 'Data Sovereignty & Privacy',
      description: 'Your biometric logs, progress photos, and health history are confidential. We provide transparent export tools and maintain strict role-based access limits.',
      icon: Lock,
      tag: 'Granular RBAC',
      accent: 'emerald'
    }
  ];

  const wellnessApproach = [
    {
      phase: '01',
      title: 'Progressive Overload & Movement Mechanics',
      description: 'Systematic progression in strength, volume, and cardiovascular endurance paired with instructional exercise cues to prevent injury and promote tissue adaptation.',
      tag: 'Kinematic Progression',
      icon: Activity
    },
    {
      phase: '02',
      title: 'Thermodynamic & Macronutrient Balance',
      description: 'Energy balance aligned with metabolic rate calculations. Protein synthesis optimization, healthy essential fats, and structured carbohydrate fueling.',
      tag: 'Metabolic Equilibrium',
      icon: Scale
    },
    {
      phase: '03',
      title: 'Circadian Sleep & Neural Recovery',
      description: 'Tracking sleep latency and restorative sleep cycles to ensure physical tissue repair and balanced cortisol levels for sustained performance.',
      tag: 'Circadian Latency',
      icon: Compass
    },
    {
      phase: '04',
      title: 'Consistent Habit Architecture',
      description: 'Gamified achievement milestones, community challenges, and scheduled routine calendars that transform conscious effort into effortless daily habits.',
      tag: 'Habit Formation',
      icon: Award
    }
  ];

  const leadershipPlaceholders = [
    {
      name: '[Lead Architect Placeholder]',
      initials: 'LA',
      role: 'Platform Founder & Full-Stack Architect',
      specialty: 'MERN Engineering & Distributed Systems',
      bio: 'Envisioned the platform to unify fragmented fitness tracking tools into a single deterministic, privacy-respecting wellness suite.'
    },
    {
      name: '[Exercise Science Lead Placeholder]',
      initials: 'ES',
      role: 'Head of Physical Training Protocols',
      specialty: 'Kinesiology & Biomechanics (CSCS)',
      bio: 'Oversees the master exercise database, form safety rubrics, and standardized progressive overload routine templates.'
    },
    {
      name: '[Dietetics Specialist Placeholder]',
      initials: 'DS',
      role: 'Nutrition & Metabolic Science Advisor',
      specialty: 'Clinical Nutrition & Macro Balance (RD)',
      bio: 'Guides the rule-based caloric calculation engine, nutrient reference values, and balanced dietary meal plan structures.'
    },
    {
      name: '[Community Director Placeholder]',
      initials: 'CD',
      role: 'Community & Member Experience Lead',
      specialty: 'Habit Formation & Behavioral Health',
      bio: 'Fosters an encouraging community space for peer discussions, challenge participation, and milestone celebration.'
    }
  ];

  const differentiators = [
    {
      label: 'Generative AI Dependence',
      us: 'Zero paid AI APIs. 100% deterministic, mathematically proven formulas.',
      others: 'Unpredictable AI chatbots inventing untested dietary advice.',
      badge: 'Scientific Integrity'
    },
    {
      label: 'Trainer Verification',
      us: 'Admin-vetted certification reviews and document verification.',
      others: 'Unverified self-proclaimed coaches without credential checks.',
      badge: 'Accreditation Standard'
    },
    {
      label: 'Data Portability',
      us: 'Instant PDF and CSV export of complete workout and nutrition logs.',
      others: 'Walled-garden platforms that lock your health records behind paywalls.',
      badge: 'User Ownership'
    },
    {
      label: 'Role Architecture',
      us: '3 dedicated portals with granular RBAC for Users, Trainers, and Admin.',
      others: 'Single generic interface attempting to serve all user types poorly.',
      badge: 'Clean Separation'
    }
  ];

  return (
    <div className="w-full bg-white text-[#26332D]">
      {/* 1. EDITORIAL ABOUT HERO SECTION */}
      <section className="relative pt-8 pb-14 sm:pt-10 sm:pb-16 lg:pt-14 lg:pb-20 bg-[#F4F8F6] border-b border-[#DDE7E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#DDE7E2] text-xs font-semibold text-[#159B65] shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-[#159B65]" />
              <span>Our Philosophy & Purpose</span>
            </div>
            
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#26332D] leading-[1.14]">
              Grounded in Science. <br />
              <span className="text-[#159B65]">Empowered by Transparency.</span>
            </h1>

            <p className="text-base sm:text-lg text-[#4A5B53] leading-relaxed max-w-2xl">
              We started with a simple belief: personal fitness should not be governed by opaque algorithms, commercial hype, or fragmented apps. It should be transparent, verifiable, and humane.
            </p>
          </div>

          {/* 3 Modern Metric Cards */}
          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6 pt-8 border-t border-[#DDE7E2]">
            <div className="p-6 rounded-2xl bg-white border border-[#DDE7E2] shadow-xs space-y-2 hover:border-[#159B65]/40 transition-colors">
              <div className="flex items-center justify-between">
                <span className="text-2xl font-black text-[#159B65] font-mono">01</span>
                <span className="w-2 h-2 rounded-full bg-[#159B65]" />
              </div>
              <h3 className="text-base font-bold text-[#26332D]">Scientific Integrity</h3>
              <p className="text-xs text-[#4A5B53] leading-relaxed">
                Deterministic formulas over trend-chasing gimmicks and hallucinated AI estimates.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-white border border-[#DDE7E2] shadow-xs space-y-2 hover:border-[#159B65]/40 transition-colors">
              <div className="flex items-center justify-between">
                <span className="text-2xl font-black text-[#159B65] font-mono">02</span>
                <span className="w-2 h-2 rounded-full bg-[#159B65]" />
              </div>
              <h3 className="text-base font-bold text-[#26332D]">Holistic Synergy</h3>
              <p className="text-xs text-[#4A5B53] leading-relaxed">
                Training, nutrition, hydration, and circadian rest operating as one continuous loop.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-white border border-[#DDE7E2] shadow-xs space-y-2 hover:border-[#159B65]/40 transition-colors">
              <div className="flex items-center justify-between">
                <span className="text-2xl font-black text-[#159B65] font-mono">03</span>
                <span className="w-2 h-2 rounded-full bg-[#159B65]" />
              </div>
              <h3 className="text-base font-bold text-[#26332D]">Human Mentorship</h3>
              <p className="text-xs text-[#4A5B53] leading-relaxed">
                Real verified coaches providing empathetic personal guidance and accountability.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. OUR GENESIS & PLATFORM PURPOSE (REFINED IMAGE COMPOSITION WITHOUT REMOVED TEXT) */}
      <section className="py-16 sm:py-20 lg:py-24 bg-white border-b border-[#DDE7E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            
            <div className="lg:col-span-6 space-y-6">
              <span className="text-xs uppercase tracking-widest font-bold text-[#159B65]">
                Our Genesis
              </span>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#26332D] tracking-tight leading-snug">
                Solving the Fragmentation of Everyday Health Management.
              </h2>
              <div className="space-y-4 text-sm sm:text-base text-[#4A5B53] leading-relaxed">
                <p>
                  Like countless fitness enthusiasts and trainers, we experienced the fatigue of having workout logs in one app, food weigh-ins in another, hydration in a third, and client communication trapped in messaging threads.
                </p>
                <p>
                  Worse yet, the recent wave of fitness technology has rushed to replace sound kinesiology and dietetics with costly, unverified AI models that invent arbitrary macronutrient targets and dangerous training spikes.
                </p>
                <p>
                  We built the Fitness Tracker & Management Platform to bring sanity back to health tracking. By combining 23 core wellness capabilities under a proven, deterministic MERN architecture, we empower users with accurate telemetry and connect them with verified human coaches.
                </p>
              </div>

              <div className="pt-2 flex flex-wrap gap-3 text-xs font-semibold text-[#26332D]">
                <span className="px-3 py-1.5 rounded-lg bg-[#F4F8F6] border border-[#DDE7E2]">
                  23 Unified Capabilities
                </span>
                <span className="px-3 py-1.5 rounded-lg bg-[#F4F8F6] border border-[#DDE7E2]">
                  Deterministic Calculations
                </span>
                <span className="px-3 py-1.5 rounded-lg bg-[#F4F8F6] border border-[#DDE7E2]">
                  Role-Based Architecture
                </span>
              </div>
            </div>

            {/* Redesigned Image Composition: Pure Visual with Elegant Frame & NO "Core Purpose" text */}
            <div className="lg:col-span-6">
              <div className="relative rounded-3xl overflow-hidden border-8 border-[#F4F8F6] shadow-xl bg-white">
                <ResilientImage
                  src="https://images.unsplash.com/photo-1540497077202-7c8a3999166f?auto=format&fit=crop&w=1000&q=80"
                  alt="Modern mindful fitness environment"
                  className="w-full h-[400px] sm:h-[460px] object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#26332D]/40 via-transparent to-transparent" />
                
                {/* Subtle minimal badge replacing the old bulky text */}
                <div className="absolute bottom-6 left-6 right-6 p-4 rounded-2xl bg-white/95 backdrop-blur-md border border-[#DDE7E2] shadow-md flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#EBF7F1] flex items-center justify-center text-[#159B65]">
                      <Cpu className="w-5 h-5 stroke-[2]" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#26332D]">Unified Wellness Ecosystem</p>
                      <p className="text-[11px] text-[#4A5B53]">Engineered for Long-Term Self-Mastery</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-[#EBF7F1] text-[#159B65]">
                    Verified
                  </span>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 3. MISSION & VISION (ASYMMETRIC EDITORIAL MANIFESTO) */}
      <section className="py-16 sm:py-20 lg:py-24 bg-[#F4F8F6] border-b border-[#DDE7E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
            {/* Mission */}
            <div className="bg-white p-8 sm:p-10 rounded-3xl border border-[#DDE7E2] shadow-xs flex flex-col justify-between space-y-6 hover:border-[#159B65]/40 transition-colors">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-12 h-12 rounded-2xl bg-[#EBF7F1] flex items-center justify-center text-[#159B65] shadow-2xs">
                    <Target className="w-6 h-6 stroke-[2]" />
                  </div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#159B65] px-3 py-1 rounded-full bg-[#EBF7F1]">
                    Operational Manifesto
                  </span>
                </div>
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-[#159B65] block mb-1">
                    Our Mission
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] tracking-tight">
                    Democratizing Transparent, Measurable Vitality.
                  </h3>
                </div>
                <p className="text-sm sm:text-base text-[#4A5B53] leading-relaxed">
                  To equip every individual—from beginner trainees to competitive athletes—with mathematically sound tools, clear telemetry, and verified human guidance to systematically attain their highest physical potential.
                </p>
              </div>

              <div className="pt-4 border-t border-[#DDE7E2] flex items-center gap-2 text-xs font-semibold text-[#159B65]">
                <CheckCircle2 className="w-4 h-4" />
                <span>Empowering Self-Directed & Coached Athletes</span>
              </div>
            </div>

            {/* Vision */}
            <div className="bg-white p-8 sm:p-10 rounded-3xl border border-[#DDE7E2] shadow-xs flex flex-col justify-between space-y-6 hover:border-[#159B65]/40 transition-colors">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-12 h-12 rounded-2xl bg-[#EBF7F1] flex items-center justify-center text-[#159B65] shadow-2xs">
                    <Zap className="w-6 h-6 stroke-[2]" />
                  </div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#159B65] px-3 py-1 rounded-full bg-[#EBF7F1]">
                    Long-Term Horizon
                  </span>
                </div>
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-[#159B65] block mb-1">
                    Our Vision
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] tracking-tight">
                    A World Free of Fitness Misinformation & Black Boxes.
                  </h3>
                </div>
                <p className="text-sm sm:text-base text-[#4A5B53] leading-relaxed">
                  A global fitness community where individuals own their health telemetry, where coaches are verified by accredited standards, and where sustainable wellness replaces predatory subscription gimmicks.
                </p>
              </div>

              <div className="pt-4 border-t border-[#DDE7E2] flex items-center gap-2 text-xs font-semibold text-[#159B65]">
                <CheckCircle2 className="w-4 h-4" />
                <span>Zero Hallucinations • Total User Data Ownership</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. CORE CULTURAL VALUES (BENTO 4-CARD MATRIX) */}
      <section className="py-16 sm:py-20 lg:py-24 bg-white border-b border-[#DDE7E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mx-auto text-center space-y-2 pb-12">
            <span className="text-xs uppercase tracking-widest font-bold text-[#159B65]">
              Guiding Principles
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#26332D] tracking-tight">
              Our Core Cultural Values
            </h2>
            <p className="text-sm sm:text-base text-[#4A5B53] leading-relaxed">
              Every feature, schema, and interface interaction is designed according to these four pillars.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {coreValues.map((val, idx) => {
              const IconComp = val.icon;
              return (
                <div
                  key={idx}
                  className="p-8 rounded-3xl bg-[#F4F8F6] border border-[#DDE7E2] space-y-4 hover:border-[#159B65]/50 hover:bg-white shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="w-12 h-12 rounded-2xl bg-white border border-[#DDE7E2] flex items-center justify-center text-[#159B65] shadow-2xs">
                        <IconComp className="w-6 h-6 stroke-[2]" />
                      </div>
                      <span className="text-xs font-bold uppercase tracking-wider text-[#159B65] px-2.5 py-0.5 rounded bg-white border border-[#DDE7E2]">
                        {val.tag}
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-[#26332D]">{val.title}</h3>
                    <p className="text-sm text-[#4A5B53] leading-relaxed">{val.description}</p>
                  </div>
                  <div className="pt-4 border-t border-[#DDE7E2] flex items-center gap-1.5 text-xs font-semibold text-[#159B65]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Principle 0{idx + 1} Committed</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. APPROACH TO FITNESS & WELLNESS (PROGRESSIVE METHODOLOGY ROADMAP) */}
      <section className="py-16 sm:py-20 lg:py-24 bg-[#F4F8F6] border-b border-[#DDE7E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-2 pb-12">
            <span className="text-xs uppercase tracking-widest font-bold text-[#159B65]">
              The 4-Pillar Method
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#26332D] tracking-tight">
              Our Comprehensive Approach to Wellness
            </h2>
            <p className="text-sm sm:text-base text-[#4A5B53] leading-relaxed">
              Health transformation requires balanced synergy across training, nourishment, and restorative sleep.
            </p>
          </div>

          <div className="space-y-5">
            {wellnessApproach.map((item, idx) => {
              return (
                <div
                  key={idx}
                  className="bg-white p-7 sm:p-8 rounded-3xl border border-[#DDE7E2] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6 hover:border-[#159B65]/40 transition-colors"
                >
                  <div className="flex items-start gap-5">
                    <div className="w-12 h-12 rounded-2xl bg-[#EBF7F1] flex items-center justify-center text-[#159B65] shrink-0 font-mono font-bold text-base shadow-2xs">
                      {item.phase}
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#159B65] px-2 py-0.5 rounded bg-[#F4F8F6] border border-[#DDE7E2]">
                          {item.tag}
                        </span>
                      </div>
                      <h3 className="text-lg sm:text-xl font-bold text-[#26332D]">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[#4A5B53] leading-relaxed max-w-3xl">
                        {item.description}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 flex items-center gap-2 text-xs font-semibold text-[#159B65] bg-[#EBF7F1] px-4 py-2 rounded-xl self-start md:self-center">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Standardized Protocol</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. TEAM INTRODUCTION (EDITORIAL PROFILE CARDS) */}
      <section className="py-16 sm:py-20 lg:py-24 bg-white border-b border-[#DDE7E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto space-y-2 pb-12">
            <span className="text-xs uppercase tracking-widest font-bold text-[#159B65]">
              Project Leadership & Science
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#26332D] tracking-tight">
              Platform Stewardship Team
            </h2>
            <p className="text-sm sm:text-base text-[#4A5B53] leading-relaxed">
              Clearly marked organizational and scientific advisory placeholders guiding platform development.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-7 sm:gap-8">
            {leadershipPlaceholders.map((member, idx) => (
              <div
                key={idx}
                className="bg-[#F4F8F6] p-7 rounded-3xl border border-[#DDE7E2] shadow-xs flex flex-col justify-between space-y-6 hover:bg-white hover:border-[#159B65]/40 transition-all"
              >
                <div className="space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-white border border-[#DDE7E2] flex items-center justify-center text-[#159B65] font-black text-lg font-mono shadow-2xs">
                    {member.initials}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#26332D] leading-snug">
                      {member.name}
                    </h3>
                    <p className="text-xs font-bold text-[#159B65] mt-0.5">{member.role}</p>
                    <p className="text-[11px] font-medium text-[#4A5B53] uppercase tracking-wider mt-1">{member.specialty}</p>
                  </div>
                  <p className="text-xs text-[#4A5B53] leading-relaxed pt-3 border-t border-[#DDE7E2]">
                    {member.bio}
                  </p>
                </div>
                <span className="inline-block text-[10px] uppercase tracking-widest font-bold text-[#4A5B53]/70 text-center py-1.5 rounded-xl bg-white/80 border border-[#DDE7E2]">
                  Stewardship Role
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. WHY CHOOSE OUR PLATFORM? (OBJECTIVE COMPARISON MATRIX) */}
      <section className="py-16 sm:py-20 lg:py-24 bg-[#F4F8F6] border-b border-[#DDE7E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-2 pb-10">
            <span className="text-xs uppercase tracking-widest font-bold text-[#159B65]">
              Objective Comparison
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#26332D] tracking-tight">
              Why Our Architecture Stands Apart
            </h2>
            <p className="text-sm sm:text-base text-[#4A5B53] leading-relaxed">
              A transparent breakdown of how our design choices benefit your long-term health outcomes.
            </p>
          </div>

          <div className="space-y-4">
            {differentiators.map((diff, idx) => (
              <div
                key={idx}
                className="bg-white p-6 sm:p-7 rounded-3xl border border-[#DDE7E2] shadow-xs grid grid-cols-1 lg:grid-cols-12 gap-5 items-center hover:border-[#159B65]/40 transition-colors"
              >
                <div className="lg:col-span-3">
                  <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#F4F8F6] border border-[#DDE7E2] text-[#159B65] mb-1">
                    {diff.badge}
                  </span>
                  <p className="font-bold text-base text-[#26332D]">{diff.label}</p>
                </div>

                <div className="lg:col-span-5 p-3.5 rounded-2xl bg-[#EBF7F1]/50 border border-[#159B65]/20 flex items-start gap-3 text-sm text-[#26332D] font-medium">
                  <CheckCircle2 className="w-5 h-5 text-[#159B65] shrink-0 mt-0.5" />
                  <div>
                    <span className="text-xs font-bold text-[#159B65] uppercase tracking-wider block">Our Platform</span>
                    <span>{diff.us}</span>
                  </div>
                </div>

                <div className="lg:col-span-4 p-3.5 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2] text-xs text-[#4A5B53] leading-relaxed">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#4A5B53]/70 block">Traditional Ecosystem</span>
                  <span>{diff.others}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. FINAL CTA */}
      <section className="py-16 sm:py-20 bg-white text-center">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#26332D] tracking-tight">
            Ready to Experience Transparent Wellness?
          </h2>
          <p className="text-base sm:text-lg text-[#4A5B53] max-w-2xl mx-auto leading-relaxed">
            Join a community that values honest measurement, scientific principles, and certified guidance.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl text-base font-semibold text-white bg-[#159B65] hover:bg-[#159B65] shadow-sm hover:shadow-md transition-all"
            >
              <span>Create Your Account</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl text-base font-semibold text-[#26332D] bg-[#F4F8F6] hover:bg-[#EBF7F1] border border-[#DDE7E2] transition-colors"
            >
              <span>Contact Inquiries</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default AboutUsPage;
