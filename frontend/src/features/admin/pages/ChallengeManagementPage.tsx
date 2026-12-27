import React, { useState, useEffect } from 'react';
import { adminService, AdminChallengeRecord } from '../../../services/adminService';
import { resolveChallengeMeta } from '../../../utils/challengeMeta';
import {
  Trophy,
  Search,
  Plus,
  FileDown,
  RefreshCw,
  Eye,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  X,
  Award,
  Users,
} from 'lucide-react';

export const ChallengeManagementPageAdmin: React.FC = () => {
  const [challenges, setChallenges] = useState<AdminChallengeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modals state
  const [viewChallenge, setViewChallenge] = useState<AdminChallengeRecord | null>(null);
  const [editChallenge, setEditChallenge] = useState<AdminChallengeRecord | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteChallengeId, setDeleteChallengeId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    category: 'Endurance',
    targetValue: 50,
    targetUnit: 'Kilometers',
    durationDays: 30,
    rewardBadge: 'Iron Lung Champion',
    rewardPoints: 500,
    description: '',
  });

  const fetchChallenges = () => adminService.getChallenges();

  const loadChallenges = async () => {
    try {
      const data = await fetchChallenges();
      setChallenges(data);
    } catch {
      setToast({ type: 'error', message: 'Failed to retrieve platform challenges.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchChallenges()
      .then((data) => {
        if (active) setChallenges(data);
      })
      .catch(() => {
        if (active) setToast({ type: 'error', message: 'Failed to retrieve platform challenges.' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleRefresh = () => {
    setLoading(true);
    void loadChallenges();
  };

  const handleCreateChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setToast({ type: 'error', message: 'Challenge title is required.' });
      return;
    }

    setActionLoading(true);
    try {
      await adminService.createChallenge({
        name: formData.name,
        title: formData.name,
        description: formData.description,
        status: 'active',
        metadata: {
          category: formData.category,
          targetValue: Number(formData.targetValue),
          targetUnit: formData.targetUnit,
          durationDays: Number(formData.durationDays),
          rewardBadge: formData.rewardBadge,
          rewardPoints: Number(formData.rewardPoints),
          participantsCount: 0,
          rules: [
            'Log verified activity within the official platform tracker.',
            'Consistency streak required for badge multiplier.',
            'Fair play anti-cheat heuristics enforced.',
          ],
        },
      });

      setToast({ type: 'success', message: 'Challenge successfully launched.' });
      setShowAddModal(false);
      setFormData({
        name: '',
        category: 'Endurance',
        targetValue: 50,
        targetUnit: 'Kilometers',
        durationDays: 30,
        rewardBadge: 'Iron Lung Champion',
        rewardPoints: 500,
        description: '',
      });
      loadChallenges();
    } catch {
      setToast({ type: 'error', message: 'Failed to publish challenge.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editChallenge) return;

    setActionLoading(true);
    try {
      await adminService.updateChallenge(editChallenge._id, {
        name: editChallenge.name,
        title: editChallenge.name,
        description: editChallenge.description,
        status: editChallenge.status,
        metadata: {
          ...editChallenge.metadata,
        },
      });
      setToast({ type: 'success', message: 'Challenge updated.' });
      setEditChallenge(null);
      setLoading(true);
      await loadChallenges();
    } catch {
      setToast({ type: 'error', message: 'Failed to update challenge.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteChallenge = async () => {
    if (!deleteChallengeId) return;
    setActionLoading(true);
    try {
      await adminService.deleteChallenge(deleteChallengeId);
      setChallenges((prev) => prev.filter((c) => c._id !== deleteChallengeId));
      setToast({ type: 'success', message: 'Challenge eliminated.' });
      setDeleteChallengeId(null);
    } catch {
      setToast({ type: 'error', message: 'Failed to delete challenge.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleExportCSV = () => {
    const exportData = filteredChallenges.map((c) => {
      const meta = resolveChallengeMeta(c);
      return {
        ID: c._id,
        Name: c.name || c.title,
        Category: meta.category,
        Target: `${meta.targetValue} ${meta.targetUnit}`,
        DurationDays: meta.durationDays,
        Participants: meta.participantsCount,
        Points: meta.rewardPoints,
        Status: c.status,
      };
    });
    adminService.exportToCSV('platform-challenges-directory', exportData);
  };

  // Filter & Search
  const filteredChallenges = challenges.filter((c) => {
    const matchesSearch =
      (c.name || c.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.description || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
    const matchesCategory = categoryFilter === 'all' || resolveChallengeMeta(c).category === categoryFilter;
    return matchesSearch && matchesStatus && matchesCategory;
  });

  const totalCount = challenges.length;
  const activeCount = challenges.filter((c) => c.status === 'active').length;
  const totalParticipants = challenges.reduce((sum, c) => sum + resolveChallengeMeta(c).participantsCount, 0);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Toast Alert */}
      {toast && (
        <div
          className={`p-4 rounded-xl text-sm font-medium flex items-center justify-between border ${
            toast.type === 'success'
              ? 'bg-[#EBF7F1] text-[#159B65] border-[#159B65]/30'
              : 'bg-[#EBF7F1] text-[#26332D] border-[#DDE7E2]'
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
          <button onClick={() => setToast(null)} className="p-1 hover:opacity-75">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#26332D]">Challenges & Leagues Management</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Create community sprint competitions, fitness milestones, and badge reward leagues.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-white text-[#26332D] text-xs font-semibold hover:bg-[#F4F8F6] transition shadow-sm"
          >
            <FileDown className="w-4 h-4 text-[#4A5B53]" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65] transition shadow-sm"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Launch Challenge</span>
          </button>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Active Challenges</div>
            <div className="text-2xl font-bold text-[#159B65] mt-0.5">{activeCount}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Athlete Entries</div>
            <div className="text-2xl font-bold text-[#26332D] mt-0.5">{totalParticipants}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Total Challenges</div>
            <div className="text-2xl font-bold text-[#159B65] mt-0.5">{totalCount}</div>
          </div>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-[#4A5B53] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search challenges by title, rules, badge..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-[#DDE7E2] focus:border-[#159B65] focus:outline-none placeholder:text-[#26332D]"
          />
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter challenge category"
            className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-medium text-[#26332D] focus:border-[#159B65] outline-none"
          >
            <option value="all">All Categories</option>
            {Array.from(new Set(challenges.map((c) => resolveChallengeMeta(c).category))).map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-medium text-[#26332D] focus:border-[#159B65] outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="draft">Draft</option>
          </select>

          <button
            onClick={handleRefresh}
            className="p-2 rounded-xl border border-[#DDE7E2] hover:bg-[#F4F8F6] text-[#4A5B53] transition"
            title="Reload challenges"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Challenges Grid */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-[#DDE7E2] p-12 text-center">
          <RefreshCw className="w-8 h-8 text-[#159B65] animate-spin mx-auto mb-2" />
          <p className="text-xs text-[#4A5B53] font-medium">Synchronizing league challenges...</p>
        </div>
      ) : filteredChallenges.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#DDE7E2] p-12 text-center">
          <Trophy className="w-12 h-12 text-[#26332D] mx-auto mb-3" />
          <h3 className="text-sm font-bold text-[#26332D]">No challenges matching filter</h3>
          <p className="text-xs text-[#4A5B53] mt-1 max-w-sm mx-auto">
            Launch a community challenge or adjust search parameters.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredChallenges.map((c) => {
            const meta = resolveChallengeMeta(c);
            return (
            <div
              key={c._id}
              className="bg-white rounded-2xl border border-[#DDE7E2] p-5 shadow-sm flex flex-col justify-between hover:shadow-md transition"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center shrink-0">
                      <Trophy className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-[#26332D] text-sm leading-snug line-clamp-1">
                        {c.name || c.title}
                      </h3>
                      <div className="flex items-center gap-2 text-[11px] text-[#4A5B53] mt-0.5">
                        <span>{meta.category}</span>
                        <span>•</span>
                        <span>{meta.durationDays} Days</span>
                      </div>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      c.status === 'active'
                        ? 'bg-[#EBF7F1] text-[#159B65]'
                        : 'bg-[#F4F8F6] text-[#26332D]'
                    }`}
                  >
                    {c.status}
                  </span>
                </div>

                <p className="text-xs text-[#4A5B53] mt-3 line-clamp-2 leading-relaxed">
                  {c.description || 'Push past your boundaries and climb the community leaderboard.'}
                </p>

                <div className="mt-4 bg-[#F4F8F6] p-3 rounded-xl border border-[#DDE7E2] space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[#4A5B53]">Target Goal:</span>
                    <span className="font-bold text-[#26332D]">
                      {meta.targetValue} {meta.targetUnit}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#4A5B53]">Reward Badge:</span>
                    <span className="font-bold text-[#159B65]">{meta.rewardBadge}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#4A5B53]">Participants:</span>
                    <span className="font-bold text-[#159B65] flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      {meta.participantsCount} Athletes
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-[#DDE7E2] flex items-center justify-end gap-1.5">
                <button
                  onClick={() => setViewChallenge(c)}
                  className="p-1.5 rounded-lg border border-[#DDE7E2] hover:bg-[#F4F8F6] text-[#4A5B53] transition"
                  title="View Challenge Rules"
                >
                  <Eye className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setEditChallenge(c)}
                  className="p-1.5 rounded-lg border border-[#DDE7E2] hover:bg-[#F4F8F6] text-[#4A5B53] transition"
                  title="Edit Challenge"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setDeleteChallengeId(c._id)}
                  className="p-1.5 rounded-lg border border-[#DDE7E2] text-[#26332D] hover:bg-[#EBF7F1] transition"
                  title="Delete Challenge"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            );
          })}
        </div>
      )}

      {/* Modal: View Details */}
      {viewChallenge && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-md w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#159B65]" />
                <h3 className="text-sm font-bold text-[#26332D]">{viewChallenge.name || viewChallenge.title}</h3>
              </div>
              <button onClick={() => setViewChallenge(null)} className="p-1 text-[#26332D] hover:text-[#26332D]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-3 text-xs">
              <div>
                <span className="font-bold text-[#26332D] block mb-1">Challenge Overview</span>
                <p className="text-[#4A5B53] bg-[#F4F8F6] p-3 rounded-xl border border-[#DDE7E2] leading-relaxed">
                  {viewChallenge.description || 'Community fitness sprint challenge.'}
                </p>
              </div>

              <div>
                <span className="font-bold text-[#26332D] block mb-1">Official Rules & Requirements</span>
                <ul className="list-disc pl-4 space-y-1 text-[#4A5B53]">
                  {(viewChallenge.metadata?.rules || [
                    'All sessions must be verified in workout timer or logs.',
                    'Zero retroactive manual entries allowed past 24 hours.',
                    'Leaderboard scores updated in real time.',
                  ]).map((rule: string, i: number) => (
                    <li key={i}>{rule}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="pt-3 border-t border-[#DDE7E2] flex items-center justify-end">
              <button
                onClick={() => setViewChallenge(null)}
                className="px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add Challenge */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-md w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <h3 className="text-sm font-bold text-[#26332D]">Launch Fitness Challenge</h3>
              <button onClick={() => setShowAddModal(false)} className="p-1 text-[#26332D] hover:text-[#26332D]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateChallenge} className="py-4 space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-[#26332D] block mb-1">Challenge Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 100K Steps Sprint League"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  >
                    <option value="Endurance">Endurance</option>
                    <option value="Strength">Strength</option>
                    <option value="Habits">Habits & Consistency</option>
                    <option value="Nutrition">Nutrition</option>
                    <option value="Weight Loss">Weight Loss</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Duration (Days)</label>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={formData.durationDays}
                    onChange={(e) => setFormData({ ...formData, durationDays: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Target Value</label>
                  <input
                    type="number"
                    min={1}
                    value={formData.targetValue}
                    onChange={(e) => setFormData({ ...formData, targetValue: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Target Unit</label>
                  <input
                    type="text"
                    placeholder="km, steps, reps, workouts..."
                    value={formData.targetUnit}
                    onChange={(e) => setFormData({ ...formData, targetUnit: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Reward Badge Name</label>
                  <input
                    type="text"
                    value={formData.rewardBadge}
                    onChange={(e) => setFormData({ ...formData, rewardBadge: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Reward Points</label>
                  <input
                    type="number"
                    min={0}
                    value={formData.rewardPoints}
                    onChange={(e) => setFormData({ ...formData, rewardPoints: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-[#26332D] block mb-1">Challenge Description</label>
                <textarea
                  rows={2}
                  placeholder="Inspiring challenge overview..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div className="pt-4 border-t border-[#DDE7E2] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#4A5B53]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65] disabled:opacity-50"
                >
                  {actionLoading ? 'Launching...' : 'Launch Challenge'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Challenge */}
      {editChallenge && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-md w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <h3 className="text-sm font-bold text-[#26332D]">Edit Challenge</h3>
              <button onClick={() => setEditChallenge(null)} className="p-1 text-[#26332D] hover:text-[#26332D]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateChallenge} className="py-4 space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-[#26332D] block mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={editChallenge.name || editChallenge.title || ''}
                  onChange={(e) => setEditChallenge({ ...editChallenge, name: e.target.value, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-[#26332D] block mb-1">Status</label>
                <select
                  value={editChallenge.status}
                  onChange={(e) => setEditChallenge({ ...editChallenge, status: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                >
                  <option value="active">Active</option>
                  <option value="completed">Completed</option>
                  <option value="draft">Draft</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Category</label>
                  <select
                    value={resolveChallengeMeta(editChallenge).category}
                    onChange={(e) => setEditChallenge({
                      ...editChallenge,
                      metadata: { ...(editChallenge.metadata || {}), category: e.target.value },
                    })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  >
                    {['Endurance', 'Strength', 'Habits', 'Nutrition', 'Weight Loss', 'Hydration', 'General'].map((category) => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Duration (Days)</label>
                  <input
                    type="number"
                    min={1}
                    value={resolveChallengeMeta(editChallenge).durationDays}
                    onChange={(e) => setEditChallenge({
                      ...editChallenge,
                      metadata: { ...(editChallenge.metadata || {}), durationDays: Number(e.target.value) },
                    })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Target Value</label>
                  <input
                    type="number"
                    min={1}
                    value={resolveChallengeMeta(editChallenge).targetValue}
                    onChange={(e) => setEditChallenge({
                      ...editChallenge,
                      metadata: { ...(editChallenge.metadata || {}), targetValue: Number(e.target.value) },
                    })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Target Unit</label>
                  <input
                    type="text"
                    value={resolveChallengeMeta(editChallenge).targetUnit}
                    onChange={(e) => setEditChallenge({
                      ...editChallenge,
                      metadata: { ...(editChallenge.metadata || {}), targetUnit: e.target.value },
                    })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Reward Badge</label>
                  <input
                    type="text"
                    value={resolveChallengeMeta(editChallenge).rewardBadge}
                    onChange={(e) => setEditChallenge({
                      ...editChallenge,
                      metadata: { ...(editChallenge.metadata || {}), rewardBadge: e.target.value },
                    })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Reward Points</label>
                  <input
                    type="number"
                    min={0}
                    value={resolveChallengeMeta(editChallenge).rewardPoints}
                    onChange={(e) => setEditChallenge({
                      ...editChallenge,
                      metadata: { ...(editChallenge.metadata || {}), rewardPoints: Number(e.target.value) },
                    })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-[#26332D] block mb-1">Description</label>
                <textarea
                  rows={3}
                  value={editChallenge.description || ''}
                  onChange={(e) => setEditChallenge({ ...editChallenge, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div className="pt-4 border-t border-[#DDE7E2] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditChallenge(null)}
                  className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#4A5B53]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65] disabled:opacity-50"
                >
                  {actionLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal: Delete */}
      {deleteChallengeId && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-sm w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="w-10 h-10 rounded-full bg-[#EBF7F1] text-[#26332D] flex items-center justify-center mb-3">
              <AlertCircle className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-[#26332D]">Delete Challenge?</h3>
            <p className="text-xs text-[#4A5B53] mt-1 leading-relaxed">
              This will remove this competition from athlete leaderboards.
            </p>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                onClick={() => setDeleteChallengeId(null)}
                className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#4A5B53]"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteChallenge}
                disabled={actionLoading}
                className="px-4 py-2 rounded-xl bg-[#26332D] text-white text-xs font-semibold hover:bg-[#26332D] disabled:opacity-50"
              >
                {actionLoading ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChallengeManagementPageAdmin;
