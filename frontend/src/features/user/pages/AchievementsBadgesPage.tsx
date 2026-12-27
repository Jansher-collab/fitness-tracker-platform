import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Dumbbell,
  Droplets,
  Flame,
  Lock,
  Medal,
  Moon,
  RefreshCw,
  Share2,
  Sparkles,
  Star,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { userService } from '../../../services/userService';

type AchievementCategory = 'workout' | 'streak' | 'nutrition' | 'challenge';
type AchievementTier = 'Bronze' | 'Silver' | 'Gold' | 'Diamond';

interface Achievement {
  id: string;
  title: string;
  description: string;
  category: AchievementCategory;
  tier: AchievementTier;
  unlocked: boolean;
  unlockedAt?: string;
  points: number;
  currentProgress: number;
  maxProgress: number;
  requirement: string;
  iconName: string;
}

interface AchievementSummary {
  totalXp?: number;
  unlockedCount?: number;
  totalBadges?: number;
  currentStreak?: number;
  longestStreak?: number;
  completedWorkouts?: number;
}

const XP_PER_LEVEL = 250;
const CATEGORY_TABS = [
  { id: 'all', label: 'All Badges' },
  { id: 'unlocked', label: 'Earned' },
  { id: 'locked', label: 'In Progress' },
  { id: 'workout', label: 'Workouts & Lifting' },
  { id: 'streak', label: 'Streaks & Consistency' },
  { id: 'nutrition', label: 'Nutrition & Health' },
  { id: 'challenge', label: 'Challenges' },
] as const;

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Dumbbell,
  Flame,
  Zap,
  Trophy,
  Droplets,
  Moon,
  Target,
  Star,
  Award,
  Medal,
};

function number(value: unknown, fallback = 0): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

interface AchievementRecordInput {
  _id?: unknown;
  id?: unknown;
  name?: unknown;
  title?: unknown;
  description?: unknown;
  metadata?: Record<string, unknown>;
}

function categoryOf(record: AchievementRecordInput): AchievementCategory {
  const text = `${record?.metadata?.category || ''} ${record?.name || record?.title || ''} ${record?.description || ''}`.toLowerCase();
  if (text.includes('streak') || text.includes('consistency')) return 'streak';
  if (text.includes('hydration') || text.includes('water') || text.includes('nutrition')) return 'nutrition';
  if (text.includes('challenge')) return 'challenge';
  return 'workout';
}

function tierOf(value: unknown): AchievementTier {
  const tier = String(value || '').toLowerCase();
  if (tier === 'diamond' || tier === 'gold' || tier === 'silver') {
    return tier.charAt(0).toUpperCase() + tier.slice(1) as AchievementTier;
  }
  return 'Bronze';
}

function formatUnlockedAt(value?: string): string {
  if (!value) return 'Unlocked';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

async function fetchAchievementData(): Promise<{ achievements: Achievement[]; summary: AchievementSummary }> {
  const result = await userService.getAchievements();
  const records: AchievementRecordInput[] = Array.isArray(result?.achievements) ? result.achievements : [];
  return {
    achievements: records.map((record, index) => {
      const metadata: Record<string, unknown> = record?.metadata || {};
      return {
        id: String(record._id || record.id || `achievement_${index}`),
        title: String(record.name || record.title || 'Platform Milestone'),
        description: String(record.description || metadata.requirement || 'Complete the requirement to unlock this badge.'),
        category: categoryOf(record),
        tier: tierOf(metadata.tier),
        unlocked: Boolean(metadata.unlocked),
        unlockedAt: metadata.unlockedAt ? String(metadata.unlockedAt) : undefined,
        points: Math.max(0, Math.floor(number(metadata.points))),
        currentProgress: Math.max(0, Math.floor(number(metadata.progress))),
        maxProgress: Math.max(1, Math.floor(number(metadata.maxProgress, 1))),
        requirement: String(metadata.requirement || 'Complete the requirement to unlock this badge.'),
        iconName: String(metadata.icon || 'Medal'),
      };
    }),
    summary: result?.summary || {},
  };
}

export const AchievementsBadgesPage: React.FC = () => {
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [summary, setSummary] = useState<AchievementSummary>({});
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (message: string) => {
    setToastMessage(message);
    window.setTimeout(() => setToastMessage(null), 3000);
  };

  const fetchAchievements = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAchievementData();
      setAchievements(data.achievements);
      setSummary(data.summary);
    } catch {
      setAchievements([]);
      setSummary({});
      setError('Achievements could not be loaded from the platform database. Please retry.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchAchievementData()
      .then((data) => {
        if (!active) return;
        setAchievements(data.achievements);
        setSummary(data.summary);
      })
      .catch(() => {
        if (!active) return;
        setAchievements([]);
        setSummary({});
        setError('Achievements could not be loaded from the platform database. Please retry.');
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const unlockedCount = number(summary.unlockedCount, achievements.filter((badge) => badge.unlocked).length);
  const totalBadges = number(summary.totalBadges, achievements.length);
  const totalXp = number(summary.totalXp, achievements.filter((badge) => badge.unlocked).reduce((sum, badge) => sum + badge.points, 0));
  const currentLevel = Math.floor(totalXp / XP_PER_LEVEL) + 1;
  const levelProgressPct = Math.round(((totalXp % XP_PER_LEVEL) / XP_PER_LEVEL) * 100);
  const goldEarned = achievements.filter((badge) => badge.tier === 'Gold' && badge.unlocked).length;
  const diamondUnlocked = achievements.some((badge) => badge.tier === 'Diamond' && badge.unlocked);

  const filteredAchievements = useMemo(() => {
    return achievements.filter((badge) => {
      if (selectedCategory === 'all') return true;
      if (selectedCategory === 'unlocked') return badge.unlocked;
      if (selectedCategory === 'locked') return !badge.unlocked;
      return badge.category === selectedCategory;
    });
  }, [achievements, selectedCategory]);

  const handleShare = (badge: Achievement) => {
    const link = `${window.location.origin}${window.location.pathname}#${badge.id}`;
    void navigator.clipboard?.writeText(link);
    showToast(`Link for "${badge.title}" copied.`);
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#26332D] text-white px-5 py-3 rounded-2xl shadow-lg flex items-center gap-3 border border-[#159B65]">
          <CheckCircle2 className="w-5 h-5 text-[#159B65]" />
          <span className="text-sm font-medium">{toastMessage}</span>
        </div>
      )}

      <div className="bg-[#26332D] rounded-3xl p-8 text-white shadow-sm relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-white text-xs font-semibold mb-3">
              <Sparkles className="w-3.5 h-3.5 text-[#159B65]" />
              Athletic Gamification & Badges
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight">Achievements & Milestones</h1>
            <p className="text-[#DDE7E2] text-sm mt-1 max-w-xl">
              Badges are unlocked from your saved workouts, logs and goals — never from sample data.
            </p>
          </div>
          <div className="bg-white/10 backdrop-blur-md p-5 rounded-2xl border border-white/10 min-w-56">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#DDE7E2]">Player Rank</span>
              <span className="text-xs font-black bg-[#EBF7F1] text-[#159B65] px-2 py-0.5 rounded-md">
                Level {currentLevel}
              </span>
            </div>
            <p className="text-2xl font-black text-white">
              {totalXp.toLocaleString()} <span className="text-xs font-normal text-[#DDE7E2]">XP</span>
            </p>
            <div className="mt-2">
              <div className="flex justify-between text-[10px] text-[#DDE7E2] font-semibold mb-1">
                <span>Progress to Level {currentLevel + 1}</span>
                <span>{levelProgressPct}%</span>
              </div>
              <div className="w-full bg-black/30 h-2 rounded-full overflow-hidden">
                <div className="bg-[#159B65] h-full rounded-full transition-all duration-500" style={{ width: `${levelProgressPct}%` }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-white rounded-2xl border border-[#26332D]/20 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <p className="text-sm font-medium text-[#26332D]">{error}</p>
          <button
            onClick={() => void fetchAchievements()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-bold"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-[#26332D] uppercase tracking-wider">Unlocked Badges</p>
            <h3 className="text-2xl font-black text-[#26332D] mt-1">
              {unlockedCount} / {totalBadges}
            </h3>
            <p className="text-xs text-[#159B65] font-medium mt-1">
              {totalBadges > 0 ? Math.round((unlockedCount / totalBadges) * 100) : 0}% Completed
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
            <Medal className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-[#26332D] uppercase tracking-wider">Current Streak</p>
            <h3 className="text-2xl font-black text-[#26332D] mt-1">
              {number(summary.currentStreak)} <span className="text-xs font-normal text-[#26332D]">Days</span>
            </h3>
            <p className="text-xs text-[#159B65] font-medium mt-1">
              Best streak: {number(summary.longestStreak)} days
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
            <Flame className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-[#26332D] uppercase tracking-wider">Gold Badges</p>
            <h3 className="text-2xl font-black text-[#26332D] mt-1">{goldEarned} Earned</h3>
            <p className="text-xs text-[#4A5B53] font-medium mt-1">
              {number(summary.completedWorkouts)} completed workouts
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
            <Trophy className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-[#26332D] uppercase tracking-wider">Diamond Tier</p>
            <h3 className="text-2xl font-black text-[#159B65] mt-1">{diamondUnlocked ? 'Unlocked' : 'In Quest'}</h3>
            <p className="text-xs text-[#4A5B53] font-medium mt-1">{totalXp.toLocaleString()} XP earned</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
            <Star className="w-6 h-6" />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {CATEGORY_TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setSelectedCategory(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
              selectedCategory === tab.id
                ? 'bg-[#159B65] text-white shadow-sm'
                : 'bg-white text-[#26332D] hover:bg-[#F4F8F6] border border-[#DDE7E2]'
            }`}
          >
            {tab.label}
          </button>
        ))}
        <button
          onClick={() => void fetchAchievements()}
          title="Reload achievements"
          className="p-2 rounded-xl border border-[#DDE7E2] text-[#4A5B53] hover:bg-[#F4F8F6] shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {loading ? (
        <div className="bg-white rounded-3xl border border-[#DDE7E2] p-12 text-center text-sm text-[#4A5B53]">
          Loading achievements from your live activity...
        </div>
      ) : filteredAchievements.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#DDE7E2] p-12 text-center">
          <Medal className="w-10 h-10 text-[#159B65] mx-auto mb-3" />
          <p className="text-sm font-bold text-[#26332D]">No badges in this view.</p>
          <p className="text-xs text-[#4A5B53] mt-1">
            {achievements.length === 0
              ? 'No achievement definitions are available yet.'
              : 'Try another filter — your progress is calculated from saved activity.'}
          </p>
        </div>
      ) : (
        <div id="achievement-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredAchievements.map((badge) => {
            const progressPct = Math.min(100, Math.round((badge.currentProgress / badge.maxProgress) * 100));
            const Icon = ICONS[badge.iconName] || Medal;
            return (
              <div
                key={badge.id}
                className={`rounded-3xl p-6 border transition relative flex flex-col justify-between ${
                  badge.unlocked
                    ? 'bg-white border-[#DDE7E2] shadow-sm hover:shadow-md'
                    : 'bg-[#F4F8F6]/80 border-[#DDE7E2]/60 opacity-90'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#EBF7F1] text-[#159B65]">
                      {badge.tier}
                    </span>
                    <span className="text-xs font-black text-[#159B65] bg-[#EBF7F1] px-2 py-0.5 rounded-md">
                      +{badge.points} XP
                    </span>
                  </div>

                  <div className="text-center py-4">
                    <div
                      className={`w-20 h-20 mx-auto rounded-3xl flex items-center justify-center relative shadow-sm transition-transform hover:scale-105 ${
                        badge.unlocked
                          ? 'bg-[#159B65] text-white'
                          : 'bg-white text-[#4A5B53] border border-[#DDE7E2]'
                      }`}
                    >
                      {badge.unlocked ? <Icon className="w-10 h-10" /> : <Lock className="w-8 h-8" />}
                    </div>
                    <h3 className="text-base font-bold text-[#26332D] mt-4 leading-snug">{badge.title}</h3>
                    <p className="text-xs text-[#4A5B53] mt-1 leading-relaxed">{badge.description}</p>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#DDE7E2]">
                  {badge.unlocked ? (
                    <div className="flex items-center justify-between gap-2 text-xs text-[#159B65] font-bold">
                      <span className="flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" /> Unlocked
                      </span>
                      <button
                        onClick={() => handleShare(badge)}
                        title="Copy badge link"
                        className="p-1.5 rounded-lg hover:bg-[#EBF7F1] text-[#4A5B53]"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div>
                      <div className="flex justify-between text-[11px] font-bold text-[#26332D] mb-1">
                        <span>Progress</span>
                        <span>
                          {badge.currentProgress} / {badge.maxProgress}
                        </span>
                      </div>
                      <div className="w-full bg-white border border-[#DDE7E2] h-2 rounded-full overflow-hidden">
                        <div className="bg-[#159B65] h-full rounded-full transition-all duration-500" style={{ width: `${progressPct}%` }} />
                      </div>
                      <p className="text-[10px] text-[#4A5B53] mt-2">{badge.requirement}</p>
                    </div>
                  )}
                  {badge.unlocked && (
                    <p className="text-[10px] text-[#4A5B53] mt-1">{formatUnlockedAt(badge.unlockedAt)}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AchievementsBadgesPage;
