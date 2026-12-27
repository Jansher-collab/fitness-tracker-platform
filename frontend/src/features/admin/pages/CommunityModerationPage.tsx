import React, { useState, useEffect } from 'react';
import { adminService } from '../../../services/adminService';
import {
  ShieldAlert,
  Search,
  CheckCircle2,
  AlertCircle,
  X,
  Eye,
  EyeOff,
  Trash2,
  RefreshCw,
  FileDown,
  MessageSquare,
  Check,
} from 'lucide-react';

interface CommunityPost {
  _id: string;
  id?: string;
  name?: string;
  title?: string;
  description?: string;
  status: string;
  userId?: string;
  metadata?: {
    authorName?: string;
    isFlagged?: boolean;
    flagReason?: string;
    content?: string;
  };
  createdAt?: string;
}

export const CommunityModerationPage: React.FC = () => {
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'flagged' | 'hidden' | 'active'>('all');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modals state
  const [viewPost, setViewPost] = useState<CommunityPost | null>(null);
  const [deletePostId, setDeletePostId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadPosts = () => {
    adminService
      .getCommunityPosts({ limit: 200, status: 'all' })
      .then((data) => setPosts(data))
      .catch(() => setToast({ type: 'error', message: 'Failed to retrieve community feed posts.' }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadPosts();
  }, []);

  const handleDismiss = async (post: CommunityPost) => {
    setActionLoading(true);
    try {
      await adminService.dismissReport(post._id);
      setToast({ type: 'success', message: 'Report dismissed; content marked safe.' });
      loadPosts();
    } catch {
      setToast({ type: 'error', message: 'Failed to dismiss flag.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleHide = async (post: CommunityPost) => {
    setActionLoading(true);
    try {
      await adminService.hidePost(post._id);
      setToast({ type: 'success', message: 'Content hidden from community feed.' });
      loadPosts();
    } catch {
      setToast({ type: 'error', message: 'Failed to hide post.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deletePostId) return;
    setActionLoading(true);
    try {
      await adminService.deletePost(deletePostId);
      setPosts((prev) => prev.filter((p) => p._id !== deletePostId));
      setToast({ type: 'success', message: 'Community post permanently purged.' });
      setDeletePostId(null);
    } catch {
      setToast({ type: 'error', message: 'Failed to delete post.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleExportCSV = () => {
    const exportData = posts.map((p) => ({
      ID: p._id,
      Author: p.metadata?.authorName || p.userId || 'Athlete',
      Content: p.title || p.description || p.name || 'Post',
      Status: p.status,
      Flagged: p.metadata?.isFlagged ? 'Yes' : 'No',
      ReportReason: p.metadata?.flagReason || 'None',
      Date: p.createdAt ? new Date(p.createdAt).toLocaleString() : 'N/A',
    }));
    adminService.exportToCSV('community-moderation-ledger', exportData);
  };

  // Filter & Search
  const filteredPosts = posts.filter((p) => {
    const title = p.title || p.name || '';
    const desc = p.description || '';
    const author = p.metadata?.authorName || '';
    const matchesSearch =
      title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      desc.toLowerCase().includes(searchTerm.toLowerCase()) ||
      author.toLowerCase().includes(searchTerm.toLowerCase());

    const isFlagged = p.metadata?.isFlagged === true || p.status === 'flagged';
    const isHidden = p.status === 'hidden';
    const isActive = p.status === 'active';

    if (filterTab === 'flagged') return matchesSearch && (isFlagged || p.status === 'flagged');
    if (filterTab === 'hidden') return matchesSearch && isHidden;
    if (filterTab === 'active') return matchesSearch && isActive;
    return matchesSearch;
  });

  const totalPosts = posts.length;
  const flaggedCount = posts.filter((p) => p.metadata?.isFlagged || p.status === 'flagged').length;
  const hiddenCount = posts.filter((p) => p.status === 'hidden').length;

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
          <h1 className="text-2xl font-bold tracking-tight text-[#26332D]">Community Moderation & Safety</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Review reported discussions, censor inappropriate posts, and enforce community standards.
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
            onClick={loadPosts}
            className="p-2.5 rounded-xl border border-[#DDE7E2] bg-white hover:bg-[#F4F8F6] text-[#4A5B53] transition shadow-sm"
            title="Reload posts"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div
          onClick={() => setFilterTab('flagged')}
          className={`cursor-pointer bg-white p-5 rounded-2xl border transition shadow-sm ${
            filterTab === 'flagged' ? 'border-[#DDE7E2] ring-2 ring-[#DDE7E2]/20' : 'border-[#DDE7E2]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Flagged Reports</span>
            <div className="w-8 h-8 rounded-lg bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#159B65] mt-2">{flaggedCount}</div>
          <p className="text-[11px] text-[#4A5B53] mt-1">Requiring administrative review</p>
        </div>

        <div
          onClick={() => setFilterTab('hidden')}
          className={`cursor-pointer bg-white p-5 rounded-2xl border transition shadow-sm ${
            filterTab === 'hidden' ? 'border-[#DDE7E2] ring-2 ring-[#DDE7E2]/20' : 'border-[#DDE7E2]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Hidden Content</span>
            <div className="w-8 h-8 rounded-lg bg-[#EBF7F1] text-[#26332D] flex items-center justify-center font-bold">
              <EyeOff className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#26332D] mt-2">{hiddenCount}</div>
          <p className="text-[11px] text-[#4A5B53] mt-1">Censored from athlete feed</p>
        </div>

        <div
          onClick={() => setFilterTab('all')}
          className={`cursor-pointer bg-white p-5 rounded-2xl border transition shadow-sm ${
            filterTab === 'all' ? 'border-[#159B65] ring-2 ring-[#159B65]/20' : 'border-[#DDE7E2]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Total Community Posts</span>
            <div className="w-8 h-8 rounded-lg bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
              <MessageSquare className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#26332D] mt-2">{totalPosts}</div>
          <p className="text-[11px] text-[#4A5B53] mt-1">Active discussions across leagues</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-[#4A5B53] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search discussion texts, authors..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-[#DDE7E2] focus:border-[#159B65] focus:outline-none placeholder:text-[#26332D]"
          />
        </div>

        <div className="flex items-center gap-1.5 p-1 bg-[#F4F8F6] rounded-xl border border-[#DDE7E2]">
          {[
            { id: 'all', label: 'All Content' },
            { id: 'flagged', label: 'Flagged Queue' },
            { id: 'hidden', label: 'Censored / Hidden' },
            { id: 'active', label: 'Active Posts' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterTab(tab.id as 'all' | 'flagged' | 'hidden' | 'active')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                filterTab === tab.id
                  ? 'bg-white text-[#159B65] shadow-xs'
                  : 'text-[#4A5B53] hover:text-[#26332D]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Posts Table */}
      <div className="bg-white rounded-2xl border border-[#DDE7E2] shadow-sm overflow-hidden text-xs">
        {loading ? (
          <div className="p-12 text-center">
            <RefreshCw className="w-8 h-8 text-[#159B65] animate-spin mx-auto mb-2" />
            <p className="text-xs text-[#4A5B53]">Synchronizing community moderation logs...</p>
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="p-12 text-center">
            <CheckCircle2 className="w-12 h-12 text-[#159B65] mx-auto mb-3" />
            <h3 className="text-sm font-bold text-[#26332D]">No pending moderation items</h3>
            <p className="text-xs text-[#4A5B53] mt-1 max-w-sm mx-auto">
              All community discussions comply with platform behavioral guidelines.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F4F8F6]/60 border-b border-[#DDE7E2]">
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Author</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Post Content</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Report Reason</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Status</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Timestamp</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase text-right">Moderation Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE7E2]">
                {filteredPosts.map((p) => {
                  const isFlagged = p.metadata?.isFlagged || p.status === 'flagged';
                  const isHidden = p.status === 'hidden';

                  return (
                    <tr key={p._id} className="hover:bg-[#F4F8F6]/50 transition">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#26332D]">
                          {p.metadata?.authorName || 'Platform Athlete'}
                        </div>
                        <div className="text-[11px] text-[#4A5B53] font-mono">
                          ID: {p._id.slice(-6)}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 max-w-md">
                        <div className="font-medium text-[#26332D] line-clamp-1">
                          {p.title || p.name || 'Community Discussion'}
                        </div>
                        <div className="text-[11px] text-[#4A5B53] line-clamp-2">
                          {p.description || p.metadata?.content || 'Shared activity milestone.'}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        {isFlagged ? (
                          <span className="inline-flex items-center gap-1 text-[#159B65] font-semibold bg-[#EBF7F1] px-2 py-0.5 rounded-md border border-[#DDE7E2]">
                            <ShieldAlert className="w-3 h-3" />
                            {p.metadata?.flagReason || 'Reported by Users'}
                          </span>
                        ) : (
                          <span className="text-[#4A5B53]">Clean</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            isHidden
                              ? 'bg-[#EBF7F1] text-[#26332D]'
                              : isFlagged
                              ? 'bg-[#EBF7F1] text-[#159B65]'
                              : 'bg-[#EBF7F1] text-[#159B65]'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-[#4A5B53]">
                        {p.createdAt ? new Date(p.createdAt).toLocaleString() : 'N/A'}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setViewPost(p)}
                            className="p-1.5 rounded-lg border border-[#DDE7E2] hover:bg-[#F4F8F6] text-[#4A5B53] transition"
                            title="Inspect Post"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {isFlagged && (
                            <button
                              onClick={() => handleDismiss(p)}
                              className="p-1.5 rounded-lg border border-[#DDE7E2] text-[#159B65] hover:bg-[#EBF7F1] transition"
                              title="Dismiss Flag (Mark Safe)"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {!isHidden ? (
                            <button
                              onClick={() => handleHide(p)}
                              className="p-1.5 rounded-lg border border-[#DDE7E2] text-[#159B65] hover:bg-[#EBF7F1] transition"
                              title="Hide from Feed"
                            >
                              <EyeOff className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <button
                              onClick={() => handleDismiss(p)}
                              className="p-1.5 rounded-lg border border-[#DDE7E2] text-[#159B65] hover:bg-[#EBF7F1] transition"
                              title="Restore to Feed"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            onClick={() => setDeletePostId(p._id)}
                            className="p-1.5 rounded-lg border border-[#DDE7E2] text-[#26332D] hover:bg-[#EBF7F1] transition"
                            title="Purge Post"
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

      {/* Modal: View Post Inspection */}
      {viewPost && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-md w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <h3 className="text-sm font-bold text-[#26332D]">Inspect Reported Content</h3>
              <button onClick={() => setViewPost(null)} className="p-1 text-[#26332D] hover:text-[#26332D]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-3 text-xs">
              <div className="bg-[#F4F8F6] p-3 rounded-xl border border-[#DDE7E2]">
                <div className="flex justify-between items-center mb-1">
                  <span className="font-bold text-[#26332D]">{viewPost.metadata?.authorName || 'Athlete'}</span>
                  <span className="text-[#4A5B53] font-mono text-[10px]">ID: {viewPost._id}</span>
                </div>
                <p className="text-[#26332D] leading-relaxed">
                  {viewPost.description || viewPost.title || 'Post message text.'}
                </p>
              </div>

              {viewPost.metadata?.flagReason && (
                <div className="p-3 bg-[#EBF7F1] rounded-xl border border-[#DDE7E2] text-[#159B65]">
                  <span className="font-bold block mb-0.5">Flagged Reason:</span>
                  <p>{viewPost.metadata.flagReason}</p>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-[#DDE7E2] flex items-center justify-end">
              <button
                onClick={() => setViewPost(null)}
                className="px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal: Delete */}
      {deletePostId && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-sm w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="w-10 h-10 rounded-full bg-[#EBF7F1] text-[#26332D] flex items-center justify-center mb-3">
              <AlertCircle className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-[#26332D]">Purge Community Post?</h3>
            <p className="text-xs text-[#4A5B53] mt-1 leading-relaxed">
              This discussion post will be permanently deleted from the database.
            </p>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                onClick={() => setDeletePostId(null)}
                className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#4A5B53]"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={actionLoading}
                className="px-4 py-2 rounded-xl bg-[#26332D] text-white text-xs font-semibold hover:bg-[#26332D] disabled:opacity-50"
              >
                {actionLoading ? 'Deleting...' : 'Confirm Purge'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CommunityModerationPage;
