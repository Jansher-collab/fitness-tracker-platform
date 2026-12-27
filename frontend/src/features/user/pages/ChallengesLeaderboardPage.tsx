import React, { useState, useEffect, useCallback } from 'react';
import {
  Trophy,
  Clock,
  Users,
  CheckCircle2,
  ArrowUpRight,
  Zap,
  Crown,
  Search,
  Sparkles,
  AlertCircle,
  RefreshCw,
  X,
} from 'lucide-react';
import { userService } from '../../../services/userService';
import { useAuthStore } from '../../../store/authStore';
import { resolveChallengeMeta } from '../../../utils/challengeMeta';

interface Challenge {
  _id: string;
  title: string;
  description: string;
  category: string;
  targetValue: number;
  currentProgress: number;
  unit: string;
  participantsCount: number;
  joined: boolean;
  rewardPoints: number;
  badgeName: string;
  daysRemaining: number;
}

interface LeaderboardEntry {
  rank: number;
  name: string;
  role: string;
  points: number;
  workouts: number;
  isCurrentUser: boolean;
  avatarLetter: string;
  challengeTitle?: string;
  userId?: string;
}

interface ChallengeParticipant {
  name?: string;
  email?: string;
  role?: string;
  points?: number | string;
  workouts?: number | string;
  userId?: string;
  challengeId?: string;
  challengeTitle?: string;
  progress?: number | string;
}

interface ChallengeRecordInput {
  _id?: unknown;
  name?: unknown;
  title?: unknown;
  description?: unknown;
  createdAt?: string;
  metadata?: {
    endDate?: string | number;
  } | null;
}

interface ChallengeData {
  challenges: Challenge[];
  leaderboard: LeaderboardEntry[];
}

async function fetchChallengeData(currentUserId: string): Promise<ChallengeData> {
  const [records, participants] = await Promise.all([
    userService.getChallenges(),
    userService.getChallengeLeaderboard(),
  ]);

  const rawParticipants: ChallengeParticipant[] = participants || [];
  const entries: LeaderboardEntry[] = rawParticipants
    .map((entry, index) => ({
      rank: index + 1,
      name: String(entry.name || entry.email || 'Member'),
      role: String(entry.role || 'user'),
      points: Number(entry.points || 0),
      workouts: Number(entry.workouts || 0),
      isCurrentUser: String(entry.userId) === currentUserId,
      avatarLetter: String(entry.name || 'M').charAt(0).toUpperCase(),
      challengeTitle: entry.challengeTitle,
      userId: String(entry.userId),
    }))
    .sort((a: LeaderboardEntry, b: LeaderboardEntry) => b.points - a.points || b.workouts - a.workouts)
    .map((entry: LeaderboardEntry, index: number) => ({ ...entry, rank: index + 1 }));

  const challengeRecords: ChallengeRecordInput[] = records || [];
  const challenges: Challenge[] = challengeRecords.map((record) => {
    const meta = resolveChallengeMeta(record);
    const mine = rawParticipants.find(
      (entry) => String(entry.challengeId) === String(record._id) && String(entry.userId) === currentUserId
    );
    const rawEnd = record.metadata?.endDate;
    const end = rawEnd
      ? new Date(rawEnd).getTime()
      : new Date(record.createdAt || Date.now()).getTime() + meta.durationDays * 86_400_000;
    const daysRemaining = Math.max(0, Math.ceil((end - Date.now()) / 86_400_000));
    return {
      _id: String(record._id),
      title: String(record.name || record.title || 'Fitness Challenge'),
      description: String(record.description || ''),
      category: meta.category,
      targetValue: meta.targetValue,
      currentProgress: Number(mine?.progress || 0),
      unit: meta.targetUnit,
      participantsCount: meta.participantsCount,
      joined: Boolean(mine),
      rewardPoints: meta.rewardPoints,
      badgeName: meta.rewardBadge,
      daysRemaining,
    };
  });

  return { challenges, leaderboard: entries };
}

export const ChallengesLeaderboardPage: React.FC = () => {
  const { user } = useAuthStore();
  const currentUserId = user?.id || user?._id || '';
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'joined' | 'active'>('all');
  const [search, setSearch] = useState('');
  const [selectedChallenge, setSelectedChallenge] = useState<Challenge | null>(null);
  const [progressInput, setProgressInput] = useState<number>(1);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, message: msg });
    setTimeout(() => setToast(null), 3500);
  };

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchChallengeData(currentUserId);
      setLeaderboard(data.leaderboard);
      setChallenges(data.challenges);
    } catch {
      setError('Unable to synchronize challenges and leaderboard from the platform database.');
      setChallenges([]);
      setLeaderboard([]);
    } finally {
      setLoading(false);
    }
  }, [currentUserId]);

  useEffect(() => {
    let active = true;
    fetchChallengeData(currentUserId)
      .then((data) => {
        if (!active) return;
        setLeaderboard(data.leaderboard);
        setChallenges(data.challenges);
      })
      .catch(() => {
        if (!active) return;
        setError('Unable to synchronize challenges and leaderboard from the platform database.');
        setChallenges([]);
        setLeaderboard([]);
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [currentUserId]);

  const handleToggleJoin = async (challengeId: string) => {
    const target = challenges.find((c) => c._id === challengeId);
    if (!target) return;
    const joined = !target.joined;
    setChallenges((prev) => prev.map((c) => c._id === challengeId
      ? { ...c, joined, participantsCount: Math.max(0, c.participantsCount + (joined ? 1 : -1)), currentProgress: joined ? c.currentProgress : 0 }
      : c));
    try {
      await userService.joinChallenge(challengeId, joined);
      showToast('success', joined ? `Joined "${target.title}".` : `Left "${target.title}".`);
      await refresh();
    } catch {
      await refresh();
      showToast('error', 'Could not update your challenge participation.');
    }
  };

  const handleLogProgress = async () => {
    if (!selectedChallenge) return;
    const amount = Number(progressInput);
    if (!Number.isFinite(amount) || amount <= 0) {
      showToast('error', 'Enter a positive progress amount.');
      return;
    }
    try {
      await userService.logChallengeProgress(selectedChallenge._id, amount);
      setSelectedChallenge(null);
      setProgressInput(1);
      showToast('success', `Logged ${amount} ${selectedChallenge.unit} towards "${selectedChallenge.title}".`);
      await refresh();
    } catch {
      showToast('error', 'Could not log progress for this challenge.');
    }
  };

  const filteredChallenges = challenges.filter((c) => {
    if (filter === 'joined' && !c.joined) return false;
    if (filter === 'active' && c.daysRemaining <= 0) return false;
    if (search && !`${c.title} ${c.category}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const myRank = leaderboard.find((entry) => entry.isCurrentUser)?.rank;

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-2xl shadow-lg flex items-center gap-3 border text-sm font-medium ${
          toast.type === 'success'
            ? 'bg-white border-[#159B65]/30 text-[#159B65]'
            : 'bg-white border-[#26332D]/20 text-[#26332D]'
        }`}>
          {toast.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
          <span>{toast.message}</span>
        </div>
      )}

      <div className="bg-[#26332D] rounded-3xl p-8 text-white shadow-sm relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-white text-xs font-semibold mb-3">
              <Trophy className="w-3.5 h-3.5" />
              Community Competitions
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight">Challenges & Leaderboard</h1>
            <p className="text-[#DDE7E2] text-sm mt-1 max-w-xl">
              Join live platform challenges, track verified progress and earn reward badges.
            </p>
          </div>
          <div className="flex items-center gap-4 bg-white/10 px-5 py-3.5 rounded-2xl border border-white/10">
            <Trophy className="w-8 h-8 text-[#DDE7E2]" />
            <div>
              <p className="text-xs text-[#DDE7E2] font-semibold uppercase">Your Rank</p>
              <p className="text-2xl font-black text-white">{myRank ? `#${myRank}` : '—'}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-4 shadow-sm border border-[#DDE7E2] flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0">
          {([
            { id: 'all', label: 'All Challenges' },
            { id: 'joined', label: 'My Challenges' },
            { id: 'active', label: 'Ending Soon' },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                filter === tab.id ? 'bg-[#159B65] text-white' : 'bg-[#F4F8F6] text-[#4A5B53] hover:bg-[#EBF7F1]'
              }`}
            >
              {tab.label}
            </button>
          ))}
          <button
            onClick={refresh}
            title="Refresh challenges"
            className="p-2 rounded-xl border border-[#DDE7E2] text-[#4A5B53] hover:bg-[#F4F8F6]"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#4A5B53] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search challenges by keyword..."
            className="w-full pl-10 pr-4 py-2 bg-white border border-[#DDE7E2] rounded-xl text-xs text-[#26332D] focus:ring-2 focus:ring-[#159B65] outline-none"
          />
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 rounded-xl border border-[#26332D]/20 bg-[#F4F8F6] text-xs font-medium text-[#26332D]">
          <AlertCircle className="w-4 h-4" />
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#26332D] flex items-center gap-2">
              <Zap className="w-5 h-5 text-[#159B65]" />
              Platform Challenges
            </h2>
            <span className="text-xs text-[#4A5B53] font-medium">{filteredChallenges.length} challenges available</span>
          </div>

          {loading ? (
            <div className="bg-white rounded-2xl border border-[#DDE7E2] p-12 text-center">
              <RefreshCw className="w-8 h-8 text-[#159B65] animate-spin mx-auto mb-2" />
              <p className="text-xs text-[#4A5B53] font-medium">Synchronizing challenges...</p>
            </div>
          ) : filteredChallenges.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#DDE7E2] p-12 text-center">
              <Trophy className="w-10 h-10 text-[#4A5B53] mx-auto mb-3" />
              <p className="text-sm font-bold text-[#26332D]">No challenges available</p>
              <p className="text-xs text-[#4A5B53] mt-1">Check back when an administrator publishes a new challenge.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredChallenges.map((ch) => {
                const progressPct = Math.min(100, Math.round(((ch.currentProgress || 0) / ch.targetValue) * 100));
                const isCompleted = progressPct >= 100;
                return (
                  <div key={ch._id} className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm hover:shadow-md transition flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <span className="px-2.5 py-1 rounded-lg bg-[#EBF7F1] text-[#159B65] text-[11px] font-bold">{ch.category}</span>
                        <div className="flex items-center gap-1 text-[11px] font-semibold text-[#4A5B53]">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{ch.daysRemaining} days left</span>
                        </div>
                      </div>
                      <h3 className="text-base font-bold text-[#26332D] leading-snug">{ch.title}</h3>
                      <p className="text-xs text-[#4A5B53] mt-1 line-clamp-2 leading-relaxed">{ch.description}</p>
                      {ch.joined ? (
                        <div className="mt-4 pt-4 border-t border-[#DDE7E2]">
                          <div className="flex justify-between text-xs font-bold text-[#26332D] mb-1.5">
                            <span>Progress ({ch.currentProgress} / {ch.targetValue} {ch.unit})</span>
                            <span className={isCompleted ? 'text-[#159B65]' : 'text-[#4A5B53]'}>{progressPct}%</span>
                          </div>
                          <div className="w-full bg-[#F4F8F6] h-2.5 rounded-full overflow-hidden">
                            <div className="h-full rounded-full bg-[#159B65] transition-all duration-500" style={{ width: `${progressPct}%` }} />
                          </div>
                        </div>
                      ) : (
                        <div className="mt-4 pt-4 border-t border-[#DDE7E2] flex items-center justify-between text-xs text-[#4A5B53]">
                          <span className="flex items-center gap-1 font-medium">
                            <Users className="w-3.5 h-3.5" /> {ch.participantsCount} participants
                          </span>
                          <span className="font-bold text-[#159B65] flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5" /> +{ch.rewardPoints} pts
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="mt-5 pt-3 border-t border-[#DDE7E2] flex items-center justify-between gap-3">
                      {ch.joined ? (
                        <>
                          <button
                            onClick={() => setSelectedChallenge(ch)}
                            className="flex-1 py-2 rounded-xl bg-[#159B65] hover:bg-[#159B65] text-white font-bold text-xs transition"
                          >
                            Log Progress
                          </button>
                          <button
                            onClick={() => handleToggleJoin(ch._id)}
                            className="px-3 py-2 rounded-xl text-xs font-semibold text-[#4A5B53] hover:bg-[#F4F8F6]"
                          >
                            Leave
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={() => handleToggleJoin(ch._id)}
                          className="w-full py-2.5 rounded-xl bg-[#26332D] hover:bg-[#4A5B53] text-white font-bold text-xs flex items-center justify-center gap-1.5"
                        >
                          Join Challenge
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm">
            <div className="flex items-center justify-between pb-4 border-b border-[#DDE7E2]">
              <div className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-[#159B65]" />
                <h3 className="font-bold text-base text-[#26332D]">Challenge Leaderboard</h3>
              </div>
              <span className="text-[11px] font-bold text-[#4A5B53] uppercase tracking-wider">Live</span>
            </div>
            {leaderboard.length === 0 ? (
              <p className="text-xs text-[#4A5B53] py-8 text-center">
                No challenge participants yet. Join a challenge to appear on the leaderboard.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2 pt-4 pb-6 text-center border-b border-[#DDE7E2]">
                  {[1, 0, 2].map((index) => {
                    const entry = leaderboard[index];
                    if (!entry) return <div key={index} />;
                    return (
                      <div key={entry.rank} className={index === 0 ? 'pt-4' : 'pt-6'}>
                        <div className={`w-12 h-12 rounded-2xl bg-[#F4F8F6] text-[#26332D] font-bold mx-auto flex items-center justify-center border-2 ${
                          index === 0 ? 'border-[#159B65] w-14 h-14' : 'border-[#DDE7E2]'
                        }`}>
                          {entry.avatarLetter}
                        </div>
                        <p className="text-xs font-bold text-[#26332D] mt-2 truncate">{entry.name}</p>
                        <p className="text-[11px] font-bold text-[#159B65]">{entry.points.toLocaleString()} pts</p>
                      </div>
                    );
                  })}
                </div>
                <div className="divide-y divide-[#F4F8F6] pt-2">
                  {leaderboard.map((entry) => (
                    <div
                      key={`${entry.userId || entry.name}-${entry.rank}`}
                      className={`flex items-center justify-between py-3 px-3 rounded-2xl transition ${
                        entry.isCurrentUser ? 'bg-[#EBF7F1] border border-[#159B65]/30 font-semibold' : 'hover:bg-[#F4F8F6]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-5 text-center text-xs font-black text-[#4A5B53]">#{entry.rank}</span>
                        <div className="w-8 h-8 rounded-xl bg-[#F4F8F6] text-[#26332D] font-bold flex items-center justify-center text-xs">
                          {entry.avatarLetter}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-[#26332D]">
                            {entry.name} {entry.isCurrentUser && <span className="text-[#159B65] text-[10px]">(You)</span>}
                          </p>
                          <p className="text-[10px] text-[#4A5B53]">
                            {entry.workouts} check-ins{entry.challengeTitle ? ` · ${entry.challengeTitle}` : ''}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-black text-[#26332D]">{entry.points.toLocaleString()}</span>
                        <span className="text-[10px] text-[#4A5B53] block font-normal">pts</span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {selectedChallenge && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl border border-[#DDE7E2]">
            <div className="flex items-center justify-between pb-4 border-b border-[#DDE7E2]">
              <div>
                <h3 className="font-bold text-base text-[#26332D]">Log Challenge Progress</h3>
                <p className="text-xs text-[#4A5B53]">{selectedChallenge.title}</p>
              </div>
              <button onClick={() => setSelectedChallenge(null)} className="text-[#4A5B53] hover:text-[#159B65]" aria-label="Close progress dialog">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="py-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#26332D] mb-1">
                  Amount to add ({selectedChallenge.unit})
                </label>
                <input
                  type="number"
                  min="1"
                  value={progressInput}
                  onChange={(e) => setProgressInput(Number(e.target.value))}
                  className="w-full px-4 py-2.5 bg-white border border-[#DDE7E2] rounded-xl text-sm font-bold text-[#26332D] focus:ring-2 focus:ring-[#159B65] outline-none"
                />
              </div>
              <div className="bg-[#EBF7F1] rounded-2xl p-4 text-xs text-[#26332D]">
                <p className="font-bold">Current: {selectedChallenge.currentProgress} / {selectedChallenge.targetValue} {selectedChallenge.unit}</p>
                <p className="mt-1 text-[#4A5B53]">Points are awarded proportionally to the challenge reward pool.</p>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-3 border-t border-[#DDE7E2]">
              <button onClick={() => setSelectedChallenge(null)} className="px-4 py-2 rounded-xl text-xs font-bold text-[#4A5B53] hover:bg-[#F4F8F6]">
                Cancel
              </button>
              <button onClick={handleLogProgress} className="px-6 py-2 rounded-xl text-xs font-bold bg-[#159B65] hover:bg-[#159B65] text-white">
                Save Progress
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChallengesLeaderboardPage;
