import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, GraduationCap, PlayCircle, ShieldCheck } from 'lucide-react';
import TutorialLibrary from '../../tutorials/components/TutorialLibrary';

export const TutorialsPage: React.FC = () => {
  return (
    <div className="bg-[#F4F8F6]">
      <section className="border-b border-[#DDE7E2] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#EBF7F1] px-3 py-1 text-xs font-bold text-[#159B65]">
              <GraduationCap className="h-3.5 w-3.5" />
              Learn FitTrack
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#26332D] sm:text-4xl">
              Step-by-step video tutorials
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#4A5B53] sm:text-base">
              Watch short, verified YouTube guides for creating an account, signing in, filling in tracking
              forms, navigating each dashboard, booking trainers and using the platform's core features.
            </p>
            <div className="mt-5 flex flex-wrap gap-3 text-[11px] font-semibold text-[#4A5B53]">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DDE7E2] bg-[#F4F8F6] px-3 py-1.5">
                <PlayCircle className="h-3.5 w-3.5 text-[#159B65]" /> Responsive playback
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DDE7E2] bg-[#F4F8F6] px-3 py-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[#159B65]" /> Admin-published only
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <TutorialLibrary
          audience="public"
          mode="public"
          emptyMessage="No published tutorials yet. Please check back soon."
        />

        <div className="mt-10 rounded-2xl border border-[#DDE7E2] bg-white p-6 text-center">
          <h2 className="text-base font-extrabold text-[#26332D]">Ready to put the guides into practice?</h2>
          <p className="mt-1 text-xs text-[#4A5B53]">
            Create your free account or sign in to start tracking workouts and nutrition.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-[#159B65] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#118052]"
            >
              Create account <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-[#DDE7E2] bg-white px-5 py-2.5 text-xs font-bold text-[#26332D] hover:bg-[#F4F8F6]"
            >
              Sign in
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default TutorialsPage;
