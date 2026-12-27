import React from 'react';
import { Dumbbell, ShieldCheck, Utensils } from 'lucide-react';
import TutorialLibrary from '../../tutorials/components/TutorialLibrary';

export const UserTutorialsPage: React.FC = () => {
  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="rounded-3xl border border-[#DDE7E2] bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#EBF7F1] px-3 py-1 text-xs font-bold text-[#159B65]">
              <Dumbbell className="h-3.5 w-3.5" />
              Approved for members
            </span>
            <h1 className="mt-3 text-2xl font-extrabold text-[#26332D] sm:text-3xl">Fitness Tutorials</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4A5B53]">
              Learn exercise technique, workout structure and diet fundamentals from videos submitted by
              trainers and approved by FitTrack administrators. Only approved videos appear here.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DDE7E2] bg-[#F4F8F6] px-3 py-1.5 text-[11px] font-semibold text-[#4A5B53]">
              <Utensils className="h-3.5 w-3.5 text-[#159B65]" /> Exercise · Workout · Diet
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DDE7E2] bg-[#F4F8F6] px-3 py-1.5 text-[11px] font-semibold text-[#4A5B53]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#159B65]" /> Admin reviewed
            </span>
          </div>
        </div>
      </div>

      <TutorialLibrary
        audience="fitness"
        mode="user"
        emptyMessage="No approved fitness tutorials are available yet."
      />
    </div>
  );
};

export default UserTutorialsPage;
