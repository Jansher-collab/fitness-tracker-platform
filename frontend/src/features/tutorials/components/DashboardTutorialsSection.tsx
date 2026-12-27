import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Video } from 'lucide-react';
import { tutorialsService, TutorialRecord } from '../../../services/tutorialsService';
import TutorialCard from './TutorialCard';

export const DashboardTutorialsSection: React.FC = () => {
  const [items, setItems] = useState<TutorialRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    tutorialsService
      .list({ audience: 'fitness', limit: 3 })
      .then((result) => {
        if (active) setItems(result.items);
      })
      .catch(() => {
        if (active) setItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="rounded-3xl border border-[#DDE7E2] bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EBF7F1] text-[#159B65]">
              <Video className="h-4 w-4" />
            </span>
            <h2 className="text-base font-extrabold text-[#26332D]">Fitness Tutorials</h2>
          </div>
          <p className="mt-1 text-xs text-[#4A5B53]">
            Admin-approved exercise, workout and nutrition videos selected for you.
          </p>
        </div>
        <Link
          to="/user/tutorials"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] px-4 py-2 text-xs font-bold text-[#26332D] hover:bg-[#EBF7F1]"
        >
          Browse all tutorials <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {loading ? (
        <div className="mt-5 rounded-2xl border border-dashed border-[#DDE7E2] px-6 py-10 text-center text-xs text-[#4A5B53]">
          Loading approved videos...
        </div>
      ) : items.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-[#DDE7E2] px-6 py-10 text-center">
          <p className="text-sm font-bold text-[#26332D]">No approved tutorials yet</p>
          <p className="mt-1 text-xs text-[#4A5B53]">
            Approved trainer submissions will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {items.map((tutorial) => (
            <TutorialCard
              key={String(tutorial._id || tutorial.id || tutorial.videoId)}
              tutorial={tutorial}
            />
          ))}
        </div>
      )}
    </section>
  );
};

export default DashboardTutorialsSection;
