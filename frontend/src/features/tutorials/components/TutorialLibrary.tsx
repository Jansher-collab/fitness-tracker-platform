import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Loader2, Search, Video } from 'lucide-react';
import {
  tutorialsService,
  TutorialAudience,
  TutorialRecord,
  TutorialListResult,
} from '../../../services/tutorialsService';
import { getErrorMessage } from '../../../utils/errorMessage';
import TutorialCard from './TutorialCard';

type LibraryMode = 'public' | 'user' | 'trainer' | 'admin';

interface TutorialLibraryProps {
  audience: TutorialAudience;
  mode: LibraryMode;
  refreshKey?: number;
  emptyMessage?: string;
  onEdit?: (tutorial: TutorialRecord) => void;
  onDelete?: (tutorial: TutorialRecord) => void;
  onReview?: (tutorial: TutorialRecord, decision: 'approve' | 'reject') => void;
  onTogglePublish?: (tutorial: TutorialRecord) => void;
}

const PUBLIC_CATEGORIES = [
  'Getting Started',
  'Registration',
  'Login & Security',
  'Forms & Tracking',
  'Dashboards',
  'Workouts',
  'Nutrition',
  'Bookings',
];

const FITNESS_CATEGORIES = [
  'Exercise Demonstration',
  'Workout Guidance',
  'Diet & Nutrition',
  'Mobility & Recovery',
  'Trainer Tips',
];

export const TutorialLibrary: React.FC<TutorialLibraryProps> = ({
  audience,
  mode,
  refreshKey = 0,
  emptyMessage,
  onEdit,
  onDelete,
  onReview,
  onTogglePublish,
}) => {
  const [items, setItems] = useState<TutorialRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');

  const canManage = mode === 'admin';
  const showStatus = mode === 'admin' || mode === 'trainer';
  const categories = audience === 'public' ? PUBLIC_CATEGORIES : FITNESS_CATEGORIES;
  const statusOptions = audience === 'public'
    ? ['published', 'unpublished']
    : ['pending', 'approved', 'rejected'];

  const load = useCallback(async () => {
    // refreshKey is a deliberate cache-busting dependency for parent mutations.
    void refreshKey;
    setLoading(true);
    setError('');
    try {
      const result: TutorialListResult = await tutorialsService.list({
        audience,
        category: category === 'all' ? undefined : category,
        status: status === 'all' ? undefined : status,
        search: appliedSearch || undefined,
        all: mode === 'admin' ? true : undefined,
        mine: mode === 'trainer' ? true : undefined,
        limit: 60,
      });
      setItems(result.items);
    } catch (err) {
      setError(getErrorMessage(err, 'Tutorials could not be loaded right now.'));
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [audience, category, status, appliedSearch, mode, refreshKey]);

  useEffect(() => {
    // Defer state updates out of the effect body (React lint rule).
    void Promise.resolve().then(load);
  }, [load]);

  return (
    <section className="space-y-5">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setAppliedSearch(search.trim());
        }}
        className="bg-white rounded-2xl border border-[#DDE7E2] p-4 shadow-sm"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_180px_180px_auto] sm:items-end">
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#4A5B53]">
              Search tutorials
            </span>
            <span className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4A5B53]" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by title, description or category"
                className="w-full rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] py-2.5 pl-9 pr-3 text-xs text-[#26332D] placeholder:text-[#4A5B53]/70 focus:border-[#159B65] focus:outline-none focus:ring-2 focus:ring-[#159B65]/10"
              />
            </span>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#4A5B53]">
              Category
            </span>
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="w-full rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] px-3 py-2.5 text-xs text-[#26332D] focus:border-[#159B65] focus:outline-none focus:ring-2 focus:ring-[#159B65]/10"
            >
              <option value="all">All categories</option>
              {categories.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </label>

          {showStatus && (
            <label className="block">
              <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#4A5B53]">
                Status
              </span>
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                className="w-full rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] px-3 py-2.5 text-xs text-[#26332D] focus:border-[#159B65] focus:outline-none focus:ring-2 focus:ring-[#159B65]/10"
              >
                <option value="all">All statuses</option>
                {statusOptions.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </label>
          )}

          <button
            type="submit"
            className="rounded-xl bg-[#159B65] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#118052]"
          >
            Apply
          </button>
        </div>
      </form>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-[#B42318]/20 bg-[#FDF0F0] px-4 py-3 text-xs text-[#B42318]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#DDE7E2] bg-white py-16 text-xs text-[#4A5B53]">
          <Loader2 className="h-4 w-4 animate-spin text-[#159B65]" />
          Loading tutorials...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#DDE7E2] bg-white px-6 py-16 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#EBF7F1] text-[#159B65]">
            <Video className="h-5 w-5" />
          </div>
          <p className="text-sm font-bold text-[#26332D]">
            {emptyMessage || 'No tutorials match these filters.'}
          </p>
          <p className="mt-1 text-xs text-[#4A5B53]">
            Try another category or clear your search to see more videos.
          </p>
        </div>
      ) : (
        <>
          <p className="text-[11px] font-semibold text-[#4A5B53]">
            {items.length} tutorial{items.length === 1 ? '' : 's'} available
          </p>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {items.map((tutorial) => (
              <TutorialCard
                key={String(tutorial._id || tutorial.id || tutorial.videoId)}
                tutorial={tutorial}
                showStatus={showStatus}
                canManage={canManage}
                onEdit={onEdit}
                onDelete={onDelete}
                onReview={onReview}
                onTogglePublish={onTogglePublish}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
};

export default TutorialLibrary;
