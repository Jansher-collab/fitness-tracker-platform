import React, { useState, useEffect, useCallback } from 'react';
import { useAuthStore } from '../../../store/authStore';
import { trainerService, TrainerReview } from '../../../services/trainerService';
import {
  Star,
  MessageSquare,
  Search,
  Filter,
  Download,
  FileText,
  CheckCircle2,
  AlertCircle,
  CornerDownRight,
  Send,
  X,
  RefreshCw,
  ThumbsUp,
  Award,
} from 'lucide-react';

export const ReviewsRatingsPage: React.FC = () => {
  const { user } = useAuthStore();
  const [reviews, setReviews] = useState<TrainerReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [ratingFilter, setRatingFilter] = useState<number | 'all'>('all');
  const [replyFilter, setReplyFilter] = useState<'all' | 'replied' | 'pending'>('all');

  // Replying state
  const [activeReplyId, setActiveReplyId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);

  const trainerId = user?.id || user?._id || '';

  const loadReviews = useCallback(() => {
    return trainerService
      .getReviews({ trainerId })
      .then((data) => {
        setReviews(data || []);
        setError(null);
      })
      .catch(() => {
        setError('Failed to fetch client reviews and ratings.');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [trainerId]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  // Derived Metrics
  const totalReviews = reviews.length;
  const averageRating =
    totalReviews > 0
      ? (
          reviews.reduce((acc, r) => acc + (r.metadata?.rating || 5), 0) /
          totalReviews
        ).toFixed(1)
      : '5.0';

  const ratingCounts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  reviews.forEach((r) => {
    const star = Math.min(5, Math.max(1, Math.round(r.metadata?.rating || 5)));
    ratingCounts[star] = (ratingCounts[star] || 0) + 1;
  });

  const repliedCount = reviews.filter((r) => !!r.metadata?.trainerReply).length;
  const pendingCount = totalReviews - repliedCount;
  const fiveStarPct = totalReviews > 0 ? Math.round((ratingCounts[5] / totalReviews) * 100) : 100;

  // Filtered reviews
  const filteredReviews = reviews.filter((review) => {
    const meta = review.metadata;
    const clientName = (meta?.clientName || '').toLowerCase();
    const comment = (meta?.comment || review.description || '').toLowerCase();
    const query = searchQuery.toLowerCase();

    const matchesSearch = clientName.includes(query) || comment.includes(query);

    const matchesRating =
      ratingFilter === 'all' || Math.round(meta?.rating || 5) === ratingFilter;

    const hasReply = !!meta?.trainerReply;
    const matchesReply =
      replyFilter === 'all' ||
      (replyFilter === 'replied' && hasReply) ||
      (replyFilter === 'pending' && !hasReply);

    return matchesSearch && matchesRating && matchesReply;
  });

  const handleOpenReply = (reviewId: string, currentReply?: string) => {
    setActiveReplyId(reviewId);
    setReplyText(currentReply || '');
  };

  const handleCancelReply = () => {
    setActiveReplyId(null);
    setReplyText('');
  };

  const handleSubmitReply = async (reviewId: string) => {
    if (!replyText.trim()) return;
    setSubmittingReply(true);
    try {
      await trainerService.replyToReview(reviewId, replyText.trim());
      setToast({ type: 'success', message: 'Coach response published successfully!' });
      setActiveReplyId(null);
      setReplyText('');
      await loadReviews();
    } catch {
      setToast({ type: 'error', message: 'Failed to submit response. Please try again.' });
    } finally {
      setSubmittingReply(false);
    }
  };

  const handleExportCSV = () => {
    const exportData = reviews.map((r) => ({
      ClientName: r.metadata?.clientName || 'Anonymous Client',
      Rating: r.metadata?.rating || 5,
      Comment: r.metadata?.comment || r.description || '',
      Date: r.metadata?.date || r.createdAt || 'N/A',
      VerifiedSession: r.metadata?.sessionVerified ? 'Yes' : 'No',
      TrainerReply: r.metadata?.trainerReply || 'None',
      RepliedAt: r.metadata?.repliedAt || 'N/A',
    }));
    trainerService.exportToCSV(`Trainer_Reviews_${new Date().toISOString().split('T')[0]}`, exportData);
    setToast({ type: 'success', message: 'Reviews exported to CSV successfully!' });
  };

  const handleExportPDF = () => {
    const sections = reviews.map((r) => ({
      title: `${r.metadata?.clientName || 'Client'} â€” ${r.metadata?.rating || 5} Stars (${r.metadata?.date || 'N/A'})`,
      lines: [
        `Comment: "${r.metadata?.comment || r.description || 'No comment provided.'}"`,
        r.metadata?.trainerReply ? `Coach Reply: "${r.metadata.trainerReply}"` : 'Status: Awaiting Coach Response',
      ],
    }));
    trainerService.exportToPDF('Client Reviews & Satisfaction Report', sections);
    setToast({ type: 'success', message: 'Reviews report exported to PDF successfully!' });
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Toast Alert */}
      {toast && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between border ${
            toast.type === 'success'
              ? 'bg-[#EBF7F1] text-[#159B65] border-[#DDE7E2]'
              : 'bg-[#EBF7F1] text-[#26332D] border-[#DDE7E2]'
          }`}
        >
          <div className="flex items-center gap-2.5 text-sm font-medium">
            {toast.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
            <span>{toast.message}</span>
          </div>
          <button onClick={() => setToast(null)} className="p-1 hover:opacity-75">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#EBF7F1] text-[#159B65]">
              Reputation & Trust
            </span>
            <span className="text-xs text-[#4A5B53] font-medium">Updated Real-Time</span>
          </div>
          <h1 className="text-2xl font-bold text-[#26332D] mt-1">Reviews & Ratings</h1>
          <p className="text-sm text-[#4A5B53] mt-0.5">
            Monitor verified client feedback, track your satisfaction score, and reply to coaching testimonials.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={loadReviews}
            disabled={loading}
            className="p-2.5 bg-white border border-[#DDE7E2] text-[#26332D] rounded-xl hover:bg-[#F4F8F6] transition-colors"
            title="Refresh reviews"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#159B65]' : ''}`} />
          </button>
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-3.5 py-2.5 bg-white border border-[#DDE7E2] text-[#26332D] rounded-xl text-sm font-medium hover:bg-[#F4F8F6] transition-colors shadow-sm"
          >
            <Download className="w-4 h-4 text-[#4A5B53]" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={handleExportPDF}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#159B65] text-white rounded-xl text-sm font-medium hover:bg-[#159B65] transition-colors shadow-sm"
          >
            <FileText className="w-4 h-4" />
            <span>Export PDF Report</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-[#4A5B53] uppercase tracking-wider">
              Overall Score
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-extrabold text-[#26332D]">{averageRating}</span>
              <span className="text-sm text-[#4A5B53] font-semibold">/ 5.0</span>
            </div>
            <div className="flex items-center gap-1 mt-1.5">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  className={`w-3.5 h-3.5 ${
                    s <= Math.round(Number(averageRating))
                      ? 'fill-[#159B65] text-[#159B65]'
                      : 'text-[#26332D]'
                  }`}
                />
              ))}
              <span className="text-xs text-[#4A5B53] ml-1 font-medium">Top Tier</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
            <Star className="w-6 h-6 fill-[#159B65] text-[#159B65]" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-[#4A5B53] uppercase tracking-wider">
              Total Testimonials
            </span>
            <p className="text-3xl font-extrabold text-[#26332D] mt-1">{totalReviews}</p>
            <p className="text-xs text-[#159B65] font-semibold mt-1 flex items-center gap-1">
              <Award className="w-3.5 h-3.5" /> 100% Verified Clients
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
            <MessageSquare className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-[#4A5B53] uppercase tracking-wider">
              5-Star Satisfaction
            </span>
            <p className="text-3xl font-extrabold text-[#26332D] mt-1">{fiveStarPct}%</p>
            <p className="text-xs text-[#4A5B53] mt-1">
              {ratingCounts[5]} of {totalReviews} reviews
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
            <ThumbsUp className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-[#4A5B53] uppercase tracking-wider">
              Response Rate
            </span>
            <p className="text-3xl font-extrabold text-[#26332D] mt-1">
              {totalReviews > 0 ? Math.round((repliedCount / totalReviews) * 100) : 100}%
            </p>
            <p className="text-xs text-[#4A5B53] mt-1">
              {pendingCount > 0 ? `${pendingCount} awaiting response` : 'All reviews addressed'}
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
            <CornerDownRight className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Ratings Breakdown Card */}
      <div className="bg-white rounded-2xl p-6 border border-[#DDE7E2] shadow-sm">
        <h3 className="text-base font-bold text-[#26332D] mb-4">Rating Breakdown</h3>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {[5, 4, 3, 2, 1].map((stars) => {
            const count = ratingCounts[stars] || 0;
            const percentage = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
            return (
              <div
                key={stars}
                onClick={() => setRatingFilter(ratingFilter === stars ? 'all' : stars)}
                className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                  ratingFilter === stars
                    ? 'border-[#159B65] bg-[#EBF7F1]/50 shadow-sm'
                    : 'border-[#DDE7E2] bg-[#F4F8F6] hover:border-[#DDE7E2]'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-semibold text-[#26332D] mb-1.5">
                  <span className="flex items-center gap-1">
                    {stars} <Star className="w-3.5 h-3.5 fill-[#159B65] text-[#159B65]" />
                  </span>
                  <span>{count} ({percentage}%)</span>
                </div>
                <div className="w-full bg-[#F4F8F6] rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-[#159B65] h-2 rounded-full transition-all duration-300"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white rounded-2xl p-4 border border-[#DDE7E2] shadow-sm flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#4A5B53] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by client name or feedback text..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-sm focus:outline-none focus:border-[#159B65] text-[#26332D] placeholder-[#4A5B53]"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#26332D] hover:text-[#26332D]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 bg-[#F4F8F6] border border-[#DDE7E2] px-3 py-1.5 rounded-xl text-xs font-medium text-[#26332D]">
            <Filter className="w-3.5 h-3.5 text-[#4A5B53]" />
            <span>Stars:</span>
            <select
              value={ratingFilter}
              onChange={(e) => setRatingFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))}
              className="bg-transparent border-none text-xs font-semibold text-[#159B65] focus:outline-none cursor-pointer"
            >
              <option value="all">All Stars</option>
              <option value="5">5 Stars</option>
              <option value="4">4 Stars</option>
              <option value="3">3 Stars</option>
              <option value="2">2 Stars</option>
              <option value="1">1 Star</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-[#F4F8F6] border border-[#DDE7E2] px-3 py-1.5 rounded-xl text-xs font-medium text-[#26332D]">
            <span>Reply Status:</span>
            <select
              value={replyFilter}
              onChange={(e) => {
                const value = e.target.value;
                if (value === 'all' || value === 'replied' || value === 'pending') {
                  setReplyFilter(value);
                }
              }}
              className="bg-transparent border-none text-xs font-semibold text-[#159B65] focus:outline-none cursor-pointer"
            >
              <option value="all">All Reviews</option>
              <option value="replied">Replied</option>
              <option value="pending">Awaiting Reply</option>
            </select>
          </div>

          {(searchQuery || ratingFilter !== 'all' || replyFilter !== 'all') && (
            <button
              onClick={() => {
                setSearchQuery('');
                setRatingFilter('all');
                setReplyFilter('all');
              }}
              className="text-xs text-[#159B65] font-semibold hover:underline px-2"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Reviews List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-2xl p-6 border border-[#DDE7E2] animate-pulse space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-[#F4F8F6] rounded-full" />
                <div className="space-y-2 flex-1">
                  <div className="w-36 h-4 bg-[#F4F8F6] rounded" />
                  <div className="w-24 h-3 bg-[#F4F8F6] rounded" />
                </div>
              </div>
              <div className="w-full h-12 bg-[#F4F8F6] rounded" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="bg-white rounded-2xl p-12 border border-[#DDE7E2] text-center space-y-4">
          <AlertCircle className="w-12 h-12 text-[#26332D] mx-auto" />
          <h3 className="text-base font-bold text-[#26332D]">{error}</h3>
          <button
            onClick={loadReviews}
            className="px-4 py-2 bg-[#159B65] text-white rounded-xl text-sm font-medium hover:bg-[#159B65]"
          >
            Retry Loading
          </button>
        </div>
      ) : filteredReviews.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 border border-[#DDE7E2] text-center space-y-3">
          <MessageSquare className="w-12 h-12 text-[#4A5B53] mx-auto opacity-40" />
          <h3 className="text-base font-bold text-[#26332D]">No client reviews match your criteria</h3>
          <p className="text-xs text-[#4A5B53] max-w-sm mx-auto">
            Try adjusting your search query or reset the rating and reply filters to view all client feedback.
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
              setRatingFilter('all');
              setReplyFilter('all');
            }}
            className="mt-2 px-4 py-2 bg-[#F4F8F6] text-[#26332D] border border-[#DDE7E2] rounded-xl text-xs font-semibold hover:bg-[#F4F8F6]"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredReviews.map((review) => {
            const meta = review.metadata;
            const clientName = meta?.clientName || 'Assigned Client';
            const initials = clientName
              .split(' ')
              .map((n) => n[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();
            const rating = meta?.rating || 5;
            const comment = meta?.comment || review.description || 'No comment provided.';
            const dateValue = meta?.date || review.createdAt;
            const date = dateValue
              ? new Date(dateValue).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
              : 'Recent';
            const isReplying = activeReplyId === review._id;

            return (
              <div
                key={review._id}
                className="bg-white rounded-2xl p-6 border border-[#DDE7E2] shadow-sm hover:shadow-md transition-shadow space-y-4"
              >
                {/* Header Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    {meta?.clientAvatar ? (
                      <img
                        src={meta?.clientAvatar}
                        alt={clientName}
                        className="w-11 h-11 rounded-full object-cover border border-[#DDE7E2]"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-[#EBF7F1] text-[#159B65] font-bold text-sm flex items-center justify-center">
                        {initials}
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-[#26332D]">{clientName}</h4>
                        {meta?.sessionVerified && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#EBF7F1] text-[#159B65] border border-[#DDE7E2]">
                            <CheckCircle2 className="w-3 h-3" /> Verified Client
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-[#4A5B53] font-medium">{date}</span>
                    </div>
                  </div>

                  {/* Stars Badge */}
                  <div className="flex items-center gap-1.5 self-start sm:self-center bg-[#F4F8F6] px-3 py-1.5 rounded-xl border border-[#DDE7E2]">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${
                            s <= rating ? 'fill-[#159B65] text-[#159B65]' : 'text-[#26332D]'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-xs font-bold text-[#26332D] ml-1">{rating}.0</span>
                  </div>
                </div>

                {/* Review Body */}
                <p className="text-sm text-[#26332D] leading-relaxed bg-[#F4F8F6]/60 p-4 rounded-xl border border-[#DDE7E2]/70 italic">
                  "{comment}"
                </p>

                {/* Coach Existing Reply */}
                {meta?.trainerReply && !isReplying && (
                  <div className="ml-4 sm:ml-8 p-4 rounded-xl bg-[#EBF7F1]/70 border border-[#DDE7E2]/80 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <CornerDownRight className="w-4 h-4 text-[#159B65]" />
                        <span className="text-xs font-bold text-[#159B65]">Your Coach Response</span>
                        {meta?.repliedAt && (
                          <span className="text-[11px] text-[#4A5B53]">
                            â€¢ {new Date(meta?.repliedAt).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                      <button
                        onClick={() => handleOpenReply(review._id, meta?.trainerReply)}
                        className="text-xs text-[#159B65] hover:underline font-semibold"
                      >
                        Edit Reply
                      </button>
                    </div>
                    <p className="text-xs text-[#26332D] leading-relaxed">{meta?.trainerReply}</p>
                  </div>
                )}

                {/* Reply Composer Form */}
                {isReplying ? (
                  <div className="ml-4 sm:ml-8 p-4 rounded-xl bg-white border-2 border-[#159B65] shadow-sm space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#26332D] flex items-center gap-1.5">
                        <CornerDownRight className="w-4 h-4 text-[#159B65]" />
                        {meta?.trainerReply ? 'Edit Coach Response' : 'Write Public Coach Response'}
                      </span>
                      <button
                        onClick={handleCancelReply}
                        className="text-xs text-[#4A5B53] hover:text-[#26332D] p-1"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <textarea
                      rows={3}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Thank the client, acknowledge their progress, or offer encouragement..."
                      className="w-full p-3 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs text-[#26332D] focus:outline-none focus:border-[#159B65] focus:bg-white resize-none"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={handleCancelReply}
                        disabled={submittingReply}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#4A5B53] hover:bg-[#F4F8F6]"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleSubmitReply(review._id)}
                        disabled={submittingReply || !replyText.trim()}
                        className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-[#159B65] text-white hover:bg-[#159B65] disabled:opacity-50 transition-colors shadow-sm"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{submittingReply ? 'Publishing...' : 'Publish Response'}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  !meta?.trainerReply && (
                    <div className="flex justify-end pt-1">
                      <button
                        onClick={() => handleOpenReply(review._id)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#159B65] bg-[#EBF7F1] border border-[#DDE7E2] hover:bg-[#EBF7F1] transition-colors"
                      >
                        <CornerDownRight className="w-3.5 h-3.5" />
                        <span>Reply to Client</span>
                      </button>
                    </div>
                  )
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ReviewsRatingsPage;
