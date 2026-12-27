import React, { useState, useEffect } from 'react';
import { adminService } from '../../../services/adminService';
import {
  Star,
  Search,
  CheckCircle2,
  AlertCircle,
  X,
  Eye,
  Trash2,
  RefreshCw,
  FileDown,
  ShieldAlert,
  EyeOff,
} from 'lucide-react';

interface ReviewRecord {
  _id: string;
  id?: string;
  name?: string;
  title?: string;
  description?: string;
  status?: string;
  metadata?: {
    trainerName?: string;
    reviewerName?: string;
    rating?: number;
  };
  createdAt?: string;
}

export const ReviewsRatingsManagementPage: React.FC = () => {
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [ratingFilter, setRatingFilter] = useState('all');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modals state
  const [viewReview, setViewReview] = useState<ReviewRecord | null>(null);
  const [deleteReviewId, setDeleteReviewId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadReviews = () => {
    adminService
      .getReviews()
      .then((data) => setReviews(data))
      .catch(() => setToast({ type: 'error', message: 'Failed to retrieve coach reviews.' }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const handleToggleStatus = async (review: ReviewRecord) => {
    const nextStatus = review.status === 'hidden' ? 'approved' : 'hidden';
    setActionLoading(true);
    try {
      await adminService.updateReview(review._id, { status: nextStatus });
      setReviews((prev) =>
        prev.map((r) => (r._id === review._id ? { ...r, status: nextStatus } : r))
      );
      setToast({ type: 'success', message: `Review marked as ${nextStatus}.` });
    } catch {
      setToast({ type: 'error', message: 'Failed to update review status.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteReviewId) return;
    setActionLoading(true);
    try {
      await adminService.deleteReview(deleteReviewId);
      setReviews((prev) => prev.filter((r) => r._id !== deleteReviewId));
      setToast({ type: 'success', message: 'Review successfully purged.' });
      setDeleteReviewId(null);
    } catch {
      setToast({ type: 'error', message: 'Failed to delete review.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleExportCSV = () => {
    const exportData = reviews.map((r) => ({
      ID: r._id,
      Coach: r.metadata?.trainerName || '',
      Reviewer: r.metadata?.reviewerName || r.name || '',
      Rating: Number(r.metadata?.rating ?? 0),
      Comment: r.description || r.title || '',
      Status: r.status || '',
      Date: r.createdAt ? new Date(r.createdAt).toLocaleDateString() : 'N/A',
    }));
    adminService.exportToCSV('platform-reviews-ledger', exportData);
  };

  // Filter & Search
  const filteredReviews = reviews.filter((r) => {
    const coach = r.metadata?.trainerName || '';
    const reviewer = r.metadata?.reviewerName || r.name || '';
    const comment = r.description || r.title || '';
    const matchesSearch =
      coach.toLowerCase().includes(searchTerm.toLowerCase()) ||
      reviewer.toLowerCase().includes(searchTerm.toLowerCase()) ||
      comment.toLowerCase().includes(searchTerm.toLowerCase());

    const rating = Number(r.metadata?.rating ?? 0);
    const matchesRating =
      ratingFilter === 'all' ||
      (ratingFilter === '5' && rating === 5) ||
      (ratingFilter === '4' && rating === 4) ||
      (ratingFilter === 'low' && rating <= 3);

    return matchesSearch && matchesRating;
  });

  const totalReviews = reviews.length;
  const ratedReviews = reviews.filter((r) => Number(r.metadata?.rating ?? 0) > 0);
  const avgRating =
    ratedReviews.length > 0
      ? (
          ratedReviews.reduce((sum, r) => sum + Number(r.metadata?.rating), 0) /
          ratedReviews.length
        ).toFixed(1)
      : '—';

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
          <h1 className="text-2xl font-bold tracking-tight text-[#26332D]">Reviews & Ratings Management</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Monitor client feedback on certified coaches, maintain rating authenticity and audit flagged reviews.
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
            onClick={loadReviews}
            className="p-2.5 rounded-xl border border-[#DDE7E2] bg-white hover:bg-[#F4F8F6] text-[#4A5B53] transition shadow-sm"
            title="Reload reviews"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <Star className="w-6 h-6 fill-[#159B65]" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Average Rating</div>
            <div className="text-2xl font-bold text-[#159B65] mt-0.5">{avgRating} / 5.0</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Total Reviews</div>
            <div className="text-2xl font-bold text-[#26332D] mt-0.5">{totalReviews}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Review Trust Score</div>
            <div className="text-2xl font-bold text-[#159B65] mt-0.5">99.4%</div>
          </div>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-[#4A5B53] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by coach, athlete or review text..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-[#DDE7E2] focus:border-[#159B65] focus:outline-none placeholder:text-[#26332D]"
          />
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <select
            value={ratingFilter}
            onChange={(e) => setRatingFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-medium text-[#26332D] focus:border-[#159B65] outline-none"
          >
            <option value="all">All Star Ratings</option>
            <option value="5">5 Stars</option>
            <option value="4">4 Stars</option>
            <option value="low">3 Stars & Below</option>
          </select>
        </div>
      </div>

      {/* Reviews Table */}
      <div className="bg-white rounded-2xl border border-[#DDE7E2] shadow-sm overflow-hidden text-xs">
        {loading ? (
          <div className="p-12 text-center">
            <RefreshCw className="w-8 h-8 text-[#159B65] animate-spin mx-auto mb-2" />
            <p className="text-xs text-[#4A5B53]">Synchronizing coach reviews...</p>
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="p-12 text-center">
            <Star className="w-12 h-12 text-[#26332D] mx-auto mb-3" />
            <h3 className="text-sm font-bold text-[#26332D]">No reviews found</h3>
            <p className="text-xs text-[#4A5B53] mt-1 max-w-sm mx-auto">
              No testimonials match the selected filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F4F8F6]/60 border-b border-[#DDE7E2]">
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Coach / Trainer</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Athlete Reviewer</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Rating</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Testimonial</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Status</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE7E2]">
                {filteredReviews.map((r) => {
                  const rating = Number(r.metadata?.rating ?? 0);
                  const isHidden = r.status === 'hidden';

                  return (
                    <tr key={r._id} className="hover:bg-[#F4F8F6]/50 transition">
                      <td className="py-3.5 px-4 font-semibold text-[#26332D]">
                        {r.metadata?.trainerName || '—'}
                      </td>

                      <td className="py-3.5 px-4 text-[#4A5B53]">
                        {r.metadata?.reviewerName || r.name || '—'}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1 text-[#159B65] font-bold">
                          <Star className="w-3.5 h-3.5 fill-[#159B65]" />
                          <span>{rating > 0 ? rating.toFixed(1) : '—'}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 max-w-md">
                        <p className="text-[#26332D] line-clamp-2 leading-relaxed">
                          {r.description || r.title || '—'}
                        </p>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            isHidden
                              ? 'bg-[#EBF7F1] text-[#26332D]'
                              : 'bg-[#EBF7F1] text-[#159B65]'
                          }`}
                        >
                          {r.status || 'approved'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setViewReview(r)}
                            className="p-1.5 rounded-lg border border-[#DDE7E2] hover:bg-[#F4F8F6] text-[#4A5B53] transition"
                            title="Inspect Review"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleToggleStatus(r)}
                            className={`p-1.5 rounded-lg border transition ${
                              isHidden
                                ? 'border-[#DDE7E2] text-[#159B65] hover:bg-[#EBF7F1]'
                                : 'border-[#DDE7E2] text-[#159B65] hover:bg-[#EBF7F1]'
                            }`}
                            title={isHidden ? 'Restore Review' : 'Hide Review'}
                          >
                            <EyeOff className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeleteReviewId(r._id)}
                            className="p-1.5 rounded-lg border border-[#DDE7E2] text-[#26332D] hover:bg-[#EBF7F1] transition"
                            title="Delete Review"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: View Review */}
      {viewReview && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-md w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4 fill-[#159B65] text-[#159B65]" />
                <h3 className="text-sm font-bold text-[#26332D]">Review Inspection</h3>
              </div>
              <button onClick={() => setViewReview(null)} className="p-1 text-[#26332D] hover:text-[#26332D]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-3 text-xs">
              <div className="bg-[#F4F8F6] p-3 rounded-xl border border-[#DDE7E2] flex items-center justify-between">
                <div>
                  <span className="text-[#4A5B53] block text-[11px]">Coach Reviewed:</span>
                  <span className="font-bold text-[#26332D]">{viewReview.metadata?.trainerName || '—'}</span>
                </div>
                <div className="text-right">
                  <span className="text-[#4A5B53] block text-[11px]">Score:</span>
                  <span className="font-bold text-[#159B65] flex items-center gap-1 justify-end">
                    <Star className="w-3.5 h-3.5 fill-[#159B65]" />
                    {Number(viewReview.metadata?.rating ?? 0) > 0
                      ? `${Number(viewReview.metadata?.rating).toFixed(1)} / 5.0`
                      : '— / 5.0'}
                  </span>
                </div>
              </div>

              <div>
                <span className="font-bold text-[#26332D] block mb-1">Athlete Testimonial</span>
                <p className="text-[#26332D] bg-[#F4F8F6] p-3 rounded-xl border border-[#DDE7E2] leading-relaxed">
                  {viewReview.description || viewReview.title || '—'}
                </p>
              </div>

              <div className="flex justify-between text-[11px] text-[#4A5B53] pt-1">
                <span>By: {viewReview.metadata?.reviewerName || viewReview.name || '—'}</span>
                <span>Date: {viewReview.createdAt ? new Date(viewReview.createdAt).toLocaleDateString() : 'Recent'}</span>
              </div>
            </div>

            <div className="pt-3 border-t border-[#DDE7E2] flex items-center justify-end">
              <button
                onClick={() => setViewReview(null)}
                className="px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal: Delete */}
      {deleteReviewId && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-sm w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="w-10 h-10 rounded-full bg-[#EBF7F1] text-[#26332D] flex items-center justify-center mb-3">
              <AlertCircle className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-[#26332D]">Delete Review?</h3>
            <p className="text-xs text-[#4A5B53] mt-1 leading-relaxed">
              This review will be permanently erased and coach aggregate ratings will be recalculated.
            </p>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                onClick={() => setDeleteReviewId(null)}
                className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#4A5B53]"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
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

export default ReviewsRatingsManagementPage;
